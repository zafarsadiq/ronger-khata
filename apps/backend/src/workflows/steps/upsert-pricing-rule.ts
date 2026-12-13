import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { DiscountTier, validateDiscountTiers } from "../../lib/pricing"
import { STICKER_MODULE } from "../../modules/sticker"
import StickerModuleService from "../../modules/sticker/service"

export type UpsertPricingRuleInput = {
  // null = the global rule
  category_id: string | null
  // null = inherit the global value (category rules only)
  rate_per_sq_in: number | null
  tiers: DiscountTier[] | null
}

// The json column holds objects, so tiers are stored as { items: [...] }.
const pack = (tiers: DiscountTier[] | null) => (tiers ? { items: tiers } : null)

type Comp = { created_id?: string; previous?: Record<string, unknown> }

export const upsertPricingRuleStep = createStep(
  "upsert-pricing-rule",
  async (input: UpsertPricingRuleInput, { container }) => {
    const isGlobal = input.category_id === null

    if (input.rate_per_sq_in !== null && !(input.rate_per_sq_in > 0)) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "INVALID_RATE")
    }

    if (isGlobal && (input.rate_per_sq_in === null || input.tiers === null)) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "GLOBAL_INCOMPLETE")
    }

    if (!isGlobal && input.rate_per_sq_in === null && input.tiers === null) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "EMPTY_OVERRIDE")
    }

    if (input.tiers) {
      const error = validateDiscountTiers(input.tiers)

      if (error) {
        throw new MedusaError(MedusaError.Types.INVALID_DATA, error)
      }
    }

    const service: StickerModuleService = container.resolve(STICKER_MODULE)
    const [existing] = await service.listPricingRules({
      category_id: input.category_id,
    })

    if (existing) {
      const updated = await service.updatePricingRules({
        id: existing.id,
        rate_per_sq_in: input.rate_per_sq_in,
        tiers: pack(input.tiers),
      })

      return new StepResponse<typeof updated, Comp>(updated, {
        previous: {
          id: existing.id,
          rate_per_sq_in: existing.rate_per_sq_in,
          tiers: existing.tiers,
        },
      })
    }

    const created = await service.createPricingRules({
      category_id: input.category_id,
      rate_per_sq_in: input.rate_per_sq_in,
      tiers: pack(input.tiers),
    })

    return new StepResponse<typeof created, Comp>(created, {
      created_id: created.id,
    })
  },
  async (comp, { container }) => {
    if (!comp) {
      return
    }

    const service: StickerModuleService = container.resolve(STICKER_MODULE)

    if (comp.created_id) {
      await service.deletePricingRules(comp.created_id)
    } else if (comp.previous) {
      await service.updatePricingRules(
        comp.previous as unknown as Parameters<
          typeof service.updatePricingRules
        >[0]
      )
    }
  }
)
