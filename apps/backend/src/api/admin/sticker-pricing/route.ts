import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { STICKER_MODULE } from "../../../modules/sticker"
import StickerModuleService from "../../../modules/sticker/service"
import { unpackTiers } from "../../../lib/pricing-rules"
import { upsertPricingRuleWorkflow } from "../../../workflows/upsert-pricing-rule"
import { PutPricingRuleType } from "./validators"

// The global rule plus every category override.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const service: StickerModuleService = req.scope.resolve(STICKER_MODULE)
  const rules = await service.listPricingRules(
    {},
    { order: { created_at: "ASC" } }
  )

  res.json({
    rules: rules.map((r) => ({ ...r, tiers: unpackTiers(r.tiers) })),
  })
}

// Create or replace the global rule (no category_id) or one category override.
export async function PUT(
  req: MedusaRequest<PutPricingRuleType>,
  res: MedusaResponse
) {
  const { result } = await upsertPricingRuleWorkflow(req.scope).run({
    input: req.validatedBody,
  })

  res.json({ rule: { ...result, tiers: unpackTiers(result.tiers) } })
}
