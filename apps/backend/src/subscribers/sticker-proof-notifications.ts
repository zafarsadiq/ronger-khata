import { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import {
  ContainerRegistrationKeys,
  Modules,
} from "@medusajs/framework/utils"

// Notifies the customer by email and SMS (when providers are configured) that a
// proof or a staff reply is waiting. The link points at the protected dashboard,
// so the customer must sign in before seeing anything.
export default async function stickerProofNotifications({
  event: { name, data },
  container,
}: SubscriberArgs<{ id: string; customer_id: string }>) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const notification = container.resolve(Modules.NOTIFICATION)

  const { data: customers } = await query.graph({
    entity: "customer",
    fields: ["id", "email", "phone", "metadata"],
    filters: { id: data.customer_id },
  })
  const customer = customers[0]

  if (!customer) {
    return
  }

  const locale = (customer.metadata?.locale as string | undefined) ?? "bn"
  const template =
    name === "sticker.proof.ready" ? "proof-ready" : "proof-replied"
  const link = `${process.env.STOREFRONT_URL ?? "http://localhost:8000"}/account/proofs`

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
        template: `${template}-${locale}`,
        data: { link },
      })
    } catch (e) {
      // No provider for this channel yet: log and keep the workflow result intact.
      logger.warn(`sticker notification (${channel}) not sent: ${(e as Error).message}`)
    }
  }
}

export const config: SubscriberConfig = {
  event: ["sticker.proof.ready", "sticker.proof.replied"],
}
