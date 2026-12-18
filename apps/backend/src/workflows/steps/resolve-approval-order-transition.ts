import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import {
  CustomOrderState,
  readCustomOrderState,
  shouldEnterAwaitingPayment,
} from "../../lib/custom-order"
import { STICKER_MODULE } from "../../modules/sticker"
import StickerModuleService from "../../modules/sticker/service"

export type OrderStateTransition = {
  should_transition: boolean
  order_id: string | null
  customer_id: string | null
  from_state: CustomOrderState | null
  to_state: CustomOrderState | null
  metadata: Record<string, unknown> | null
}

const NO_TRANSITION: OrderStateTransition = {
  should_transition: false,
  order_id: null,
  customer_id: null,
  from_state: null,
  to_state: null,
  metadata: null,
}

// Decides whether a Proof Approval moves the linked order from Awaiting Proof
// to Awaiting Payment. A request still in a cart, an order already past
// awaiting_proof and an order with any unapproved custom item all stay put.
export const resolveApprovalOrderTransitionStep = createStep(
  "resolve-approval-order-transition",
  async (input: { proof_request_id: string }, { container }) => {
    const service: StickerModuleService = container.resolve(STICKER_MODULE)
    const query = container.resolve(ContainerRegistrationKeys.QUERY)

    const [request] = await service.listProofRequests({
      id: input.proof_request_id,
    })

    if (!request?.order_id) {
      return new StepResponse<OrderStateTransition>(NO_TRANSITION)
    }

    const { data: orders } = await query.graph({
      entity: "order",
      fields: ["id", "metadata", "customer_id", "items.metadata"],
      filters: { id: request.order_id },
    })
    const order = orders[0]

    if (!order) {
      return new StepResponse<OrderStateTransition>(NO_TRANSITION)
    }

    const currentState = readCustomOrderState(order.metadata)

    if (currentState !== "awaiting_proof") {
      return new StepResponse<OrderStateTransition>(NO_TRANSITION)
    }

    // Every custom item is identified by its Proof Request, not by the order
    // line item id (which is re-created when the cart becomes an order).
    const proofRequestIds = new Set<string>([request.id])
    for (const item of order.items ?? []) {
      const requestId = item?.metadata?.proof_request_id as string | undefined

      if (requestId) {
        proofRequestIds.add(requestId)
      }
    }

    const latestProofStatuses = await Promise.all(
      [...proofRequestIds].map(async (requestId) => {
        const [latest] = await service.listProofs({
          proof_request_id: requestId,
          is_latest: true,
        })

        return latest?.status ?? null
      })
    )

    if (
      !shouldEnterAwaitingPayment({ currentState, latestProofStatuses })
    ) {
      return new StepResponse<OrderStateTransition>(NO_TRANSITION)
    }

    return new StepResponse<OrderStateTransition>({
      should_transition: true,
      order_id: order.id,
      customer_id: (order.customer_id as string | null) ?? null,
      from_state: currentState,
      to_state: "awaiting_payment",
      metadata: (order.metadata ?? {}) as Record<string, unknown>,
    })
  }
)
