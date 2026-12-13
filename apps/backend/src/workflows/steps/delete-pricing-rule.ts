import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { STICKER_MODULE } from "../../modules/sticker"
import StickerModuleService from "../../modules/sticker/service"

// Removes a category override so the category inherits the global rule again.
// The global rule itself can only be edited, never deleted.
export const deletePricingRuleStep = createStep(
  "delete-pricing-rule",
  async (input: { id: string }, { container }) => {
    const service: StickerModuleService = container.resolve(STICKER_MODULE)
    const rule = await service.retrievePricingRule(input.id)

    if (rule.category_id === null) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        "CANNOT_DELETE_GLOBAL"
      )
    }

    await service.deletePricingRules(rule.id)

    return new StepResponse(true, {
      category_id: rule.category_id,
      rate_per_sq_in: rule.rate_per_sq_in,
      tiers: rule.tiers,
    })
  },
  async (prev, { container }) => {
    if (!prev) {
      return
    }

    const service: StickerModuleService = container.resolve(STICKER_MODULE)
    await service.createPricingRules(
      prev as unknown as Parameters<typeof service.createPricingRules>[0]
    )
  }
)
