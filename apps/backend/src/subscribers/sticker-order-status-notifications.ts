import { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import {
  ContainerRegistrationKeys,
  Modules,
} from "@medusajs/framework/utils"
import {
  ORDER_CUSTOM_STATUS_CHANGED_EVENT,
  readCustomOrderState,
} from "../lib/custom-order"

const TEMPLATE = "order-awaiting-payment"

type OrderCustomStatusChangedData = {
  id?: string
  order_id?: string
  customer_id?: string | null
  state?: string | null
  custom_order_state?: string | null
  previous_state?: string | null
  proof_id?: string | null
}

// Notifies the customer by email and SMS (when providers are configured) once
// the order enters Awaiting Payment, so they know payment is now due. Repeat
// approvals are ignored by the state check and the idempotency key, and a link
// points at the order page.
export default async function stickerOrderStatusNotifications({
  event: { data },
  container,
}: SubscriberArgs<OrderCustomStatusChangedData>) {
  const orderId = data.order_id ?? data.id

  if (!orderId) {
    return
  }

  if ((data.custom_order_state ?? data.state) !== "awaiting_payment") {
    return
  }

  if (data.previous_state === "awaiting_payment") {
    return
  }

  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const notification = container.resolve(Modules.NOTIFICATION)

  // Re-read the order so a revision that landed before this subscriber ran
  // does not send a notification for a state the order has already left.
  const { data: orders } = await query.graph({
    entity: "order",
    fields: ["id", "metadata", "customer_id"],
    filters: { id: orderId },
  })
  const order = orders[0]

  if (!order || readCustomOrderState(order.metadata) !== "awaiting_payment") {
    return
  }

  const customerId = order.customer_id ?? data.customer_id

  if (!customerId) {
    return
  }

  const { data: customers } = await query.graph({
    entity: "customer",
    fields: ["id", "email", "phone", "metadata"],
    filters: { id: customerId },
  })
  const customer = customers[0]

  if (!customer) {
    return
  }

  const locale = (customer.metadata?.locale as string | undefined) ?? "bn"
  const link = `${
    process.env.STOREFRONT_URL ?? "http://localhost:8000"
  }/account/orders/details/${orderId}`
  // A re-approval after a revision is a new entry into Awaiting Payment and
  // gets a new proof id; repeats of the same entry share the key.
  const entry = data.proof_id ?? "created"
  const targets = [
    { channel: "email", to: customer.email },
    { channel: "sms", to: customer.phone },
  ]

  for (const { channel, to } of targets) {
    if (!to) {
      continue
    }

    try {
      await notification.createNotifications({
        to,
        channel,
        template: `${TEMPLATE}-${locale}`,
        data: { link, order_id: orderId },
        idempotency_key: `order-awaiting-payment:${orderId}:${entry}:${channel}`,
      })
    } catch (e) {
      // No provider for this channel yet: log and keep the workflow result intact.
      logger.warn(
        `custom order notification (${channel}) not sent: ${(e as Error).message}`
      )
    }
  }
}

export const config: SubscriberConfig = {
  event: ORDER_CUSTOM_STATUS_CHANGED_EVENT,
}
