import { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import {
  ContainerRegistrationKeys,
  PaymentEvents,
} from "@medusajs/framework/utils"
import { markCustomOrderPaidWorkflow } from "../workflows/mark-custom-order-paid"

// Covers capture paths that do not pass through the store pay route, such as
// webhook confirmations, admin captures or mark-as-paid. Explicit store
// payments also reach this path; the paid transition is idempotent.
export default async function stickerPaymentCaptured({
  event: { data },
  container,
}: SubscriberArgs<{ id: string }>) {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data: payments } = await query.graph({
    entity: "payment",
    fields: ["id", "payment_collection_id", "amount", "currency_code"],
    filters: { id: data.id },
  })
  const payment = payments[0]

  if (!payment?.payment_collection_id) {
    return
  }

  const { data: links } = await query.graph({
    entity: "order_payment_collection",
    fields: ["order_id", "payment_collection_id"],
    filters: { payment_collection_id: payment.payment_collection_id },
  })
  const orderId = links[0]?.order_id

  if (!orderId) {
    return
  }

  await markCustomOrderPaidWorkflow(container).run({
    input: {
      order_id: orderId,
      payment_id: payment.id,
      payment_collection_id: payment.payment_collection_id,
      amount: payment.amount,
      currency_code: payment.currency_code,
      actor_id: "system",
    },
  })
}

export const config: SubscriberConfig = {
  event: PaymentEvents.CAPTURED,
}
