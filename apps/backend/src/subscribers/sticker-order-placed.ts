import { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import {
  buildOrderCustomStatusChangedPayload,
  CUSTOM_ORDER_STATE_METADATA_KEY,
  isCustomItem,
  ORDER_CUSTOM_STATUS_CHANGED_EVENT,
  readCustomOrderState,
  resolveCustomOrderState,
} from "../lib/custom-order"
import { latestProofStatusesForRequests } from "../lib/latest-proof-statuses"
import { STICKER_MODULE } from "../modules/sticker"
import StickerModuleService from "../modules/sticker/service"

// Safety net for orders created outside the deferred custom checkout flow.
// Placement is never recorded as payment: the dedicated workflow already links
// proof requests and writes the order_placed audit entry synchronously, so
// this subscriber only fills in what is still missing. A Custom Order created
// without a custom state receives its initial state; an existing state (or a
// ready-made order) is left untouched.
export default async function stickerOrderPlaced({
  event: { data },
  container,
}: SubscriberArgs<{ id: string }>) {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const service: StickerModuleService = container.resolve(STICKER_MODULE)
  const orderService = container.resolve(Modules.ORDER) as {
    updateOrders: (
      id: string,
      update: { metadata: Record<string, unknown> }
    ) => Promise<unknown>
  }

  const { data: orders } = await query.graph({
    entity: "order",
    fields: ["id", "metadata", "customer_id", "items.metadata"],
    filters: { id: data.id },
  })
  const order = orders[0]

  if (!order) {
    return
  }

  const existingMetadata = (order.metadata ?? {}) as Record<string, unknown>
  const existingState = readCustomOrderState(existingMetadata)
  const customItems = (order.items ?? []).filter(isCustomItem)
  let customOrderState = existingState ?? null
  let stateCreated = false

  if (!existingState && customItems.length > 0) {
    const proofRequestIds = customItems
      .map((item: { metadata?: Record<string, unknown> | null }) =>
        item.metadata?.proof_request_id as string | undefined
      )
      .filter((id): id is string => !!id)
    const latestStatuses = await latestProofStatusesForRequests(
      service,
      proofRequestIds
    )
    customOrderState = resolveCustomOrderState(latestStatuses)
    stateCreated = true

    await orderService.updateOrders(order.id, {
      metadata: {
        ...existingMetadata,
        [CUSTOM_ORDER_STATE_METADATA_KEY]: customOrderState,
      },
    })
  }

  for (const item of order.items ?? []) {
    const requestId = item?.metadata?.proof_request_id as string | undefined

    if (!requestId) {
      continue
    }

    const [request] = await service.listProofRequests({ id: requestId })

    if (!request || request.order_id === order.id) {
      continue
    }

    await service.updateProofRequests({ id: requestId, order_id: order.id })
    await service.createAuditLogs({
      entity: "proof_request",
      entity_id: requestId,
      action: "order_placed",
      actor_id: "system",
      data: {
        order_id: order.id,
        custom_order_state: customOrderState,
      },
    })
  }

  // Only a state written by this safety net enters Awaiting Payment here; the
  // deferred workflow already emitted its own event before this subscriber ran.
  if (stateCreated && customOrderState === "awaiting_payment") {
    const eventBus = container.resolve(Modules.EVENT_BUS)
    await eventBus.emit({
      name: ORDER_CUSTOM_STATUS_CHANGED_EVENT,
      data: buildOrderCustomStatusChangedPayload({
        order_id: order.id,
        customer_id: (order.customer_id as string | null) ?? null,
        custom_order_state: "awaiting_payment",
        previous_state: null,
        proof_id: null,
        proof_request_id: null,
      }),
    })
  }
}

export const config: SubscriberConfig = {
  event: "order.placed",
}
