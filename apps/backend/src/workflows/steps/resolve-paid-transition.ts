import {
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import {
  CustomOrderState,
  ORDER_NOT_FOUND,
  readCustomOrderState,
  shouldMarkCustomOrderPaid,
} from "../../lib/custom-order"

export type PaidTransition = {
  should_transition: boolean
  order_id: string
  customer_id: string | null
  from_state: CustomOrderState | null
  to_state: CustomOrderState | null
  metadata: Record<string, unknown> | null
}

// Decides whether a captured payment moves the order out of Awaiting Payment.
// Repeated captures or unrelated orders (no custom state) are left untouched.
export const resolveCustomOrderPaidTransitionStep = createStep(
  "resolve-custom-order-paid-transition",
  async (input: { order_id: string }, { container }) => {
    const query = container.resolve(ContainerRegistrationKeys.QUERY)
    const { data: orders } = await query.graph({
      entity: "order",
      fields: ["id", "metadata", "customer_id"],
      filters: { id: input.order_id },
    })
    const order = orders[0]

    if (!order) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, ORDER_NOT_FOUND)
    }

    const currentState = readCustomOrderState(order.metadata)

    if (!shouldMarkCustomOrderPaid(currentState)) {
      return new StepResponse<PaidTransition>({
        should_transition: false,
        order_id: order.id,
        customer_id: (order.customer_id as string | null) ?? null,
        from_state: currentState ?? null,
        to_state: currentState ?? null,
        metadata: (order.metadata ?? {}) as Record<string, unknown>,
      })
    }

    return new StepResponse<PaidTransition>({
      should_transition: true,
      order_id: order.id,
      customer_id: (order.customer_id as string | null) ?? null,
      from_state: currentState ?? null,
      to_state: "paid",
      metadata: (order.metadata ?? {}) as Record<string, unknown>,
    })
  }
)
