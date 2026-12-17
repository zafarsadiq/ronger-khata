import { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { STICKER_MODULE } from "../modules/sticker"
import StickerModuleService from "../modules/sticker/service"

// Safety net for orders created outside the deferred custom checkout flow.
// Placement is never recorded as payment: the dedicated workflow already links
// proof requests and writes the order_placed audit entry synchronously, so
// this subscriber only fills in what is still missing.
export default async function stickerOrderPlaced({
  event: { data },
  container,
}: SubscriberArgs<{ id: string }>) {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const service: StickerModuleService = container.resolve(STICKER_MODULE)

  const { data: orders } = await query.graph({
    entity: "order",
    fields: ["id", "metadata", "items.metadata"],
    filters: { id: data.id },
  })

  for (const item of orders[0]?.items ?? []) {
    const requestId = item?.metadata?.proof_request_id as string | undefined

    if (!requestId) {
      continue
    }

    const [request] = await service.listProofRequests({ id: requestId })

    if (!request || request.order_id === data.id) {
      continue
    }

    await service.updateProofRequests({ id: requestId, order_id: data.id })
    await service.createAuditLogs({
      entity: "proof_request",
      entity_id: requestId,
      action: "order_placed",
      actor_id: "system",
      data: {
        order_id: data.id,
        custom_order_state: orders[0]?.metadata?.custom_order_state ?? null,
      },
    })
  }
}

export const config: SubscriberConfig = {
  event: "order.placed",
}
