import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { getQuoteOptions } from "../../lib/sticker-config"
import { quoteSticker } from "../../lib/pricing"
import { STICKER_MODULE } from "../../modules/sticker"
import StickerModuleService from "../../modules/sticker/service"

export type QuoteStickerStepInput = {
  product_type: string
  width_in: number
  height_in: number
  quantity: number
}

export const quoteStickerStep = createStep(
  "quote-sticker",
  async (input: QuoteStickerStepInput, { container }) => {
    const service: StickerModuleService = container.resolve(STICKER_MODULE)
    const tiers = await service.listPricingTiers({
      product_type: input.product_type,
    })

    const result = quoteSticker(
      tiers,
      input.width_in,
      input.height_in,
      input.quantity,
      getQuoteOptions()
    )

    if (!result.ok) {
      // The message is a stable code the storefront maps to a translated text.
      throw new MedusaError(MedusaError.Types.INVALID_DATA, result.code)
    }

    return new StepResponse(result)
  }
)
