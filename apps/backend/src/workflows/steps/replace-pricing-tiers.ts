import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { PricingTierInput, validateTiers } from "../../lib/pricing"
import { STICKER_MODULE } from "../../modules/sticker"
import StickerModuleService from "../../modules/sticker/service"

type Input = { product_type: string; tiers: PricingTierInput[] }

export const replacePricingTiersStep = createStep(
  "replace-pricing-tiers",
  async (input: Input, { container }) => {
    const error = validateTiers(input.tiers)

    if (error) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, error)
    }

    const service: StickerModuleService = container.resolve(STICKER_MODULE)
    const old = await service.listPricingTiers({
      product_type: input.product_type,
    })

    if (old.length) {
      await service.deletePricingTiers(old.map((t) => t.id))
    }

    const created = await service.createPricingTiers(
      input.tiers.map((t, position) => ({
        ...t,
        product_type: input.product_type,
        position,
      }))
    )

    return new StepResponse(created, old)
  },
  async (old, { container }) => {
    if (!old) {
      return
    }

    const service: StickerModuleService = container.resolve(STICKER_MODULE)
    const current = await service.listPricingTiers({
      product_type: old[0]?.product_type,
    })

    if (current.length) {
      await service.deletePricingTiers(current.map((t) => t.id))
    }

    if (old.length) {
      await service.createPricingTiers(
        old.map(({ id: _id, created_at, updated_at, deleted_at, ...rest }) => rest)
      )
    }
  }
)
