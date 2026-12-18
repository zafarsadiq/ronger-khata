import { emitEventStep, updateOrdersStep } from "@medusajs/medusa/core-flows"
import {
  createWorkflow,
  transform,
  when,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import {
  CUSTOM_ORDER_STATE_METADATA_KEY,
  ORDER_CUSTOM_STATUS_CHANGED_EVENT,
} from "../lib/custom-order"
import { resolveCustomOrderPaidTransitionStep } from "./steps/resolve-paid-transition"
import { writeAuditLogStep } from "./steps/write-audit-log"

// Moves a Custom Order from Awaiting Payment to paid once money was captured.
// It is idempotent, writes the payment audit entry (distinct from the
// order_placed entry) and announces the status change; the notification
// subscriber ignores the paid state.
export const markCustomOrderPaidWorkflow = createWorkflow(
  "mark-custom-order-paid",
  (input: {
    order_id: string
    payment_id?: string | null
    payment_collection_id?: string | null
    amount?: unknown
    currency_code?: string | null
    actor_id?: string | null
  }) => {
    const transition = resolveCustomOrderPaidTransitionStep({
      order_id: input.order_id,
    })

    when(
      "mark-custom-order-paid",
      { transition },
      ({ transition }) => transition.should_transition
    ).then(() => {
      updateOrdersStep(
        transform({ transition }, (d) => ({
          selector: { id: d.transition.order_id },
          update: {
            metadata: {
              ...(d.transition.metadata ?? {}),
              [CUSTOM_ORDER_STATE_METADATA_KEY]: d.transition.to_state,
            },
          },
        }))
      )

      writeAuditLogStep(
        transform({ input, transition }, (d) => ({
          entity: "order",
          entity_id: d.transition.order_id,
          action: "paid",
          actor_id: d.input.actor_id ?? "system",
          data: {
            order_id: d.transition.order_id,
            payment_id: d.input.payment_id ?? null,
            payment_collection_id: d.input.payment_collection_id ?? null,
            amount: d.input.amount ?? null,
            currency_code: d.input.currency_code ?? null,
            from: d.transition.from_state,
            to: d.transition.to_state,
          },
        }))
      ).config({ name: "write-order-paid-audit-log" })

      emitEventStep({
        eventName: ORDER_CUSTOM_STATUS_CHANGED_EVENT,
        data: transform({ transition }, (d) => ({
          id: d.transition.order_id,
          order_id: d.transition.order_id,
          customer_id: d.transition.customer_id,
          state: d.transition.to_state,
          custom_order_state: d.transition.to_state,
          previous_state: d.transition.from_state,
          proof_id: null,
          proof_request_id: null,
        })),
      }).config({ name: "emit-order-custom-status-changed" })
    })

    const result = transform({ transition }, (d) => ({
      order_id: d.transition.order_id,
      state: d.transition.should_transition
        ? d.transition.to_state
        : d.transition.from_state,
    }))

    return new WorkflowResponse(result)
  }
)
