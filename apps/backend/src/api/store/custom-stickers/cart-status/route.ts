import {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import {
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils"
import { isCustomItem } from "../../../../lib/custom-order"
import { STICKER_MODULE } from "../../../../modules/sticker"
import StickerModuleService from "../../../../modules/sticker/service"

// Read-only helper for the cart UI. The real gate is the completeCart hook.
export async function GET(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) {
  const cartId = req.query.cart_id as string | undefined

  if (!cartId) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "cart_id is required")
  }

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const service: StickerModuleService = req.scope.resolve(STICKER_MODULE)
  const { data } = await query.graph({
    entity: "cart",
    fields: ["id", "customer_id", "items.id", "items.metadata"],
    filters: { id: cartId },
  })
  const cart = data[0]

  if (!cart || (cart.customer_id && cart.customer_id !== req.auth_context.actor_id)) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, "CART_NOT_FOUND")
  }

  const items = await Promise.all(
    (cart.items ?? [])
      .filter(isCustomItem)
      .map(async (i) => ({
        line_item_id: i.id,
        approved: await service.isLineItemApproved(i.id),
      }))
  )

  res.json({ blocked: items.some((i) => !i.approved), items })
}
