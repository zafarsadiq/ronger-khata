import { completeCartWorkflow } from "@medusajs/medusa/core-flows"
import {
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils"
import { STICKER_MODULE } from "../../modules/sticker"
import StickerModuleService from "../../modules/sticker/service"

// Server-side checkout gate. The order cannot be created, and payment cannot be
// captured, unless every custom item's LATEST proof version is approved.
completeCartWorkflow.hooks.validate(async ({ cart }, { container }) => {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const service: StickerModuleService = container.resolve(STICKER_MODULE)

  const { data } = await query.graph({
    entity: "cart",
    fields: ["id", "items.id", "items.metadata"],
    filters: { id: cart.id },
  })

  for (const item of data[0]?.items ?? []) {
    if (item?.metadata?.custom && !(await service.isLineItemApproved(item.id))) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        "PROOF_NOT_APPROVED"
      )
    }
  }
})
