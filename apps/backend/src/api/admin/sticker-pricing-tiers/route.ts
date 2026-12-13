import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { STICKER_MODULE } from "../../../modules/sticker"
import StickerModuleService from "../../../modules/sticker/service"
import { replacePricingTiersWorkflow } from "../../../workflows/replace-pricing-tiers"
import { PutPricingTiersType } from "./validators"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const service: StickerModuleService = req.scope.resolve(STICKER_MODULE)
  const tiers = await service.listPricingTiers(
    {},
    { order: { product_type: "ASC", min_area: "ASC" } }
  )

  res.json({ tiers })
}

// Replaces all tiers of one product type. Overlapping or invalid ranges are rejected.
export async function PUT(
  req: MedusaRequest<PutPricingTiersType>,
  res: MedusaResponse
) {
  const { result } = await replacePricingTiersWorkflow(req.scope).run({
    input: req.validatedBody,
  })

  res.json({ tiers: result })
}
