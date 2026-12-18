import { updatePaymentSessionClientDataWorkflow } from "@medusajs/medusa/core-flows"
import {
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { resolveCustomOrderPaymentStep } from "./steps/resolve-custom-order-payment"
import { selectCustomOrderPaymentSessionStep } from "./steps/select-payment-session"

// Merges client-side payment data (for example Adyen Drop-in details or Stripe
// client data) into the order's own payment session.
export const updateCustomOrderPaymentSessionWorkflow = createWorkflow(
  "update-custom-order-payment-session",
  (input: {
    order_id: string
    customer_id: string
    payment_session_id: string
    client_data: Record<string, unknown>
  }) => {
    const context = resolveCustomOrderPaymentStep({
      order_id: input.order_id,
      customer_id: input.customer_id,
    })

    const session = selectCustomOrderPaymentSessionStep(
      transform({ context, input }, ({ context, input }) => ({
        payment_sessions: context.payment_sessions,
        payment_session_id: input.payment_session_id,
      }))
    )

    const updated = updatePaymentSessionClientDataWorkflow.runAsStep({
      input: transform({ input, session }, ({ input, session }) => ({
        payment_collection_id: session.payment_collection_id,
        payment_session_id: session.id,
        client_data: input.client_data,
      })),
    })

    const result = transform(
      { session, updated },
      ({ session, updated }) => ({
        payment_collection_id: session.payment_collection_id,
        payment_session_id: session.id,
        status: updated?.status ?? session.status,
      })
    )

    return new WorkflowResponse(result)
  }
)
