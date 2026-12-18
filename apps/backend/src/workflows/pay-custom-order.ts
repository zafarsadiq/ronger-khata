import {
  addOrderTransactionStep,
  authorizePaymentSessionStep,
  capturePaymentWorkflow,
} from "@medusajs/medusa/core-flows"
import {
  createWorkflow,
  transform,
  when,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import {
  CUSTOM_ORDER_PAYMENT_STATUS,
  isCapturedPayment,
} from "../lib/custom-order"
import { markCustomOrderPaidWorkflow } from "./mark-custom-order-paid"
import { resolveCustomOrderPaymentStep } from "./steps/resolve-custom-order-payment"
import { selectCustomOrderPaymentSessionStep } from "./steps/select-payment-session"

// Authorizes the order's payment session and captures the money. Providers
// that capture at authorization time get their order transactions and paid
// transition right away; providers that authorize only are captured explicitly
// through capturePaymentWorkflow. Deferred authorization returns pending and
// leaves the order in Awaiting Payment for the webhook capture path.
export const payCustomOrderWorkflow = createWorkflow(
  "pay-custom-order",
  (input: {
    order_id: string
    customer_id: string
    payment_session_id?: string
  }) => {
    const context = resolveCustomOrderPaymentStep({
      order_id: input.order_id,
      customer_id: input.customer_id,
    })

    const session = selectCustomOrderPaymentSessionStep(
      transform({ context, input }, ({ context, input }) => ({
        payment_sessions: context.payment_sessions,
        payment_session_id: input.payment_session_id ?? null,
      }))
    )

    const payment = authorizePaymentSessionStep({ id: session.id })
    const autoCaptured = transform({ payment }, ({ payment }) =>
      isCapturedPayment(payment)
    )

    when(
      "auto-capture-order-payment",
      { payment, autoCaptured },
      ({ payment, autoCaptured }) => !!payment && autoCaptured
    ).then(() => {
      const transactions = transform(
        { payment, context },
        ({ payment, context }: any) => {
          const captures = payment?.captures ?? []

          return captures.map((capture: Record<string, any>) => ({
            order_id: context.order_id,
            amount: capture.raw_amount ?? capture.amount,
            currency_code: payment.currency_code,
            reference: "capture",
            reference_id: capture.id,
          }))
        }
      )
      addOrderTransactionStep(transactions)

      markCustomOrderPaidWorkflow.runAsStep({
        input: transform(
          { input, payment, session, context },
          ({ input, payment, session, context }: any) => ({
            order_id: input.order_id,
            payment_id: payment?.id ?? null,
            payment_collection_id:
              session.payment_collection_id ??
              context.payment_collection_id,
            amount: payment?.amount ?? null,
            currency_code:
              payment?.currency_code ?? context.currency_code,
            actor_id: input.customer_id,
          })
        ),
      }).config({ name: "mark-custom-order-paid-auto-capture" })
    })

    when(
      "capture-authorized-order-payment",
      { payment, autoCaptured },
      ({ payment, autoCaptured }) => !!payment && !autoCaptured
    ).then(() => {
      const captured = capturePaymentWorkflow.runAsStep({
        input: transform({ payment }, ({ payment }: any) => ({
          payment_id: payment.id,
        })),
      })

      markCustomOrderPaidWorkflow.runAsStep({
        input: transform(
          { input, payment, captured, session },
          ({ input, payment, captured, session }: any) => ({
            order_id: input.order_id,
            payment_id: payment?.id ?? null,
            payment_collection_id: session.payment_collection_id,
            amount: captured?.amount ?? payment?.amount ?? null,
            currency_code:
              captured?.currency_code ?? payment?.currency_code ?? null,
            actor_id: input.customer_id,
          })
        ),
      }).config({ name: "mark-custom-order-paid-after-capture" })
    })

    const result = transform(
      { input, session, payment, context },
      ({ input, session, payment, context }: any) => ({
        order_id: input.order_id,
        payment_collection_id:
          session.payment_collection_id ?? context.payment_collection_id,
        payment_session_id: session.id,
        payment_session: {
          id: session.id,
          provider_id: session.provider_id,
          status: session.status,
        },
        payment_id: payment?.id ?? null,
        payment: payment ?? null,
        status: payment
          ? CUSTOM_ORDER_PAYMENT_STATUS.CAPTURED
          : CUSTOM_ORDER_PAYMENT_STATUS.PENDING_AUTHORIZATION,
        amount: payment?.amount ?? context.total,
        currency_code:
          payment?.currency_code ?? context.currency_code,
      })
    )

    return new WorkflowResponse(result)
  }
)
