import { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { STICKER_MODULE } from "../modules/sticker"
import StickerModuleService from "../modules/sticker/service"

// After payment the cart becomes an order. Record the order id on each proof
// request (found through the proof_request_id kept in the item metadata) so
// staff can tell which approved proofs are paid and ready for production.
export default async function stickerOrderPlaced({
  event: { data },
  container,
}: SubscriberArgs<{ id: string }>) {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const service: StickerModuleService = container.resolve(STICKER_MODULE)

  const { data: orders } = await query.graph({
    entity: "order",
    fields: ["id", "items.metadata"],
    filters: { id: data.id },
  })

  for (const item of orders[0]?.items ?? []) {
    const requestId = item?.metadata?.proof_request_id as string | undefined

    if (!requestId) {
      continue
    }

    await service.updateProofRequests({ id: requestId, order_id: data.id })
    await service.createAuditLogs({
      entity: "proof_request",
      entity_id: requestId,
      action: "paid",
      actor_id: "system",
      data: { order_id: data.id },
    })
  }
}

export const config: SubscriberConfig = {
  event: "order.placed",
}
