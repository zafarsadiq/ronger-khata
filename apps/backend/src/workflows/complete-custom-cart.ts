import {
  acquireLockStep,
  createOrdersStep,
  createRemoteLinkStep,
  emitEventStep,
  releaseLockStep,
  reserveInventoryStep,
  updateCartsStep,
  useQueryGraphStep,
  validateCartItemsStep,
  validateCartTaxCountryStep,
  validateShippingStep,
} from "@medusajs/medusa/core-flows"
import {
  EventPriority,
  Modules,
  OrderWorkflowEvents,
  ReservationItemWorkflowEvents,
} from "@medusajs/framework/utils"
import {
  createWorkflow,
  parallelize,
  transform,
  when,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import {
  buildCustomOrderInput,
  buildCustomOrderInventoryInput,
  buildPromotionUsageInput,
  CUSTOM_CART_COMPLETE_FIELDS,
} from "../lib/custom-order-data"
import {
  buildOrderCustomStatusChangedPayload,
  ORDER_CUSTOM_STATUS_CHANGED_EVENT,
} from "../lib/custom-order"
import { assertCartAccessStep } from "./steps/assert-cart-access"
import { linkProofRequestsToOrderStep } from "./steps/link-proof-requests-to-order"
import { prepareCustomCartStep } from "./steps/prepare-custom-cart"
import { registerCustomOrderPromotionUsageStep } from "./steps/register-promotion-usage"

const THREE_DAYS = 60 * 60 * 24 * 3
const THIRTY_SECONDS = 30
const TWO_MINUTES = 60 * 2

// Completes a cart containing any Custom Sticker without a payment collection
// or payment session. It performs the same cart, shipping and tax validations
// and copies the cart snapshot onto the order, leaving the order unpaid and in
// the order-level custom state stored in its metadata.
export const completeCustomCartWorkflow = createWorkflow(
  {
    name: "complete-custom-cart",
    store: true,
    idempotent: false,
    retentionTime: THREE_DAYS,
  },
  (input: { cart_id: string; customer_id: string }) => {
    acquireLockStep({
      key: input.cart_id,
      timeout: THIRTY_SECONDS,
      ttl: TWO_MINUTES,
    })
    assertCartAccessStep({
      cart_id: input.cart_id,
      customer_id: input.customer_id,
    })

    const [orderCart, cartData] = parallelize(
      useQueryGraphStep({
        entity: "order_cart",
        fields: ["cart_id", "order_id"],
        filters: { cart_id: input.cart_id },
        options: { isList: false },
      }).config({ name: "custom-order-cart-query" }),
      useQueryGraphStep({
        entity: "cart",
        fields: CUSTOM_CART_COMPLETE_FIELDS,
        filters: { id: input.cart_id },
        options: { isList: false },
      }).config({ name: "custom-cart-query" })
    )

    const existingOrderId = transform(
      { orderCart },
      ({ orderCart }) => orderCart?.data?.order_id
    )

    validateCartItemsStep({ cart: cartData.data })
    const context = prepareCustomCartStep({ cart: cartData.data })

    const order = when(
      "create-custom-order",
      { existingOrderId },
      ({ existingOrderId }) => !existingOrderId
    ).then(() => {
      const cartOptionIds = transform({ cart: cartData.data }, ({ cart }) =>
        cart.shipping_methods?.map((sm: Record<string, any>) => sm.shipping_option_id)
      )
      const shippingOptionsData = useQueryGraphStep({
        entity: "shipping_option",
        fields: ["id", "shipping_profile_id"],
        filters: { id: cartOptionIds },
        options: { cache: { enable: true } },
      }).config({ name: "custom-shipping-options-query" })

      validateShippingStep({
        cart: cartData.data,
        shippingOptions: shippingOptionsData.data,
      })
      validateCartTaxCountryStep({ cart: cartData.data })

      const orderData = transform(
        { cart: cartData.data, context },
        ({ cart, context }) =>
          buildCustomOrderInput(cart, context.custom_order_state)
      )
      const createdOrders = createOrdersStep(
        transform({ orderData }, ({ orderData }) => [orderData])
      )
      const createdOrder = transform(
        { createdOrders },
        ({ createdOrders }) => createdOrders[0]
      )

      const reservationInput = transform(
        { cart: cartData.data },
        ({ cart }) => buildCustomOrderInventoryInput(cart)
      )
      const promotionUsage = transform(
        { cart: cartData.data },
        ({ cart }) => buildPromotionUsageInput(cart)
      )
      const updateCompletedAt = transform(
        { cart: cartData.data },
        ({ cart }) => ({ id: cart.id, completed_at: new Date() })
      )
      const linksToCreate = transform(
        { cart: cartData.data, createdOrder },
        ({ cart, createdOrder }) => {
          const links: Array<Record<string, Record<string, string>>> = [
            {
              [Modules.ORDER]: { order_id: createdOrder.id },
              [Modules.CART]: { cart_id: cart.id },
            },
          ]

          for (const promotion of cart.promotions ?? []) {
            links.push({
              [Modules.ORDER]: { order_id: createdOrder.id },
              [Modules.PROMOTION]: { promotion_id: promotion.id },
            })
          }

          return links
        }
      )

      const [, , createdReservations] = parallelize(
        createRemoteLinkStep(linksToCreate),
        updateCartsStep([updateCompletedAt]),
        reserveInventoryStep(reservationInput),
        registerCustomOrderPromotionUsageStep(promotionUsage),
        emitEventStep({
          eventName: OrderWorkflowEvents.PLACED,
          data: { id: createdOrder.id },
          options: { priority: EventPriority.CRITICAL },
        })
      )

      const reservationCreatedEvents = transform(
        { createdReservations, createdOrder },
        ({ createdReservations, createdOrder }) =>
          (createdReservations ?? []).map((reservation: Record<string, any>) => ({
            id: reservation.id,
            order_id: createdOrder.id,
          }))
      )
      emitEventStep({
        eventName: ReservationItemWorkflowEvents.CREATED,
        data: reservationCreatedEvents,
      }).config({ name: "custom-emit-reservation-item-created" })

      linkProofRequestsToOrderStep(
        transform(
          { createdOrder, context },
          ({ createdOrder, context }) => ({
            order_id: createdOrder.id,
            proof_requests: context.proof_requests,
            custom_order_state: context.custom_order_state,
          })
        )
      )

      return createdOrder
    })

    when(
      "emit-custom-status-changed",
      {
        order,
        existingOrderId,
        state: context.custom_order_state,
      },
      ({ order, existingOrderId, state }) =>
        !!order && !existingOrderId && state === "awaiting_payment"
    ).then(() => {
      emitEventStep({
        eventName: ORDER_CUSTOM_STATUS_CHANGED_EVENT,
        data: transform(
          { order, context, cart: cartData.data },
          ({ order, context, cart }) =>
            buildOrderCustomStatusChangedPayload({
              order_id: order?.id ?? "",
              customer_id: cart?.customer?.id ?? cart?.customer_id ?? null,
              custom_order_state: context.custom_order_state,
              previous_state: null,
              proof_id: null,
              proof_request_id: null,
            })
        ),
      }).config({ name: "emit-order-custom-status-changed" })
    })

    releaseLockStep({ key: input.cart_id })

    const result = transform(
      { order, existingOrderId },
      ({ order, existingOrderId }) => ({
        id: order?.id ?? existingOrderId,
      })
    )

    return new WorkflowResponse(result)
  }
)
