import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { quoteSticker } from "../../lib/pricing"
import { loadPricing } from "../../lib/pricing-rules"
import { getQuoteOptions } from "../../lib/sticker-config"

export type QuoteStickerStepInput = {
  category_ids: string[]
  width_in: number
  height_in: number
  quantity: number
}

export const quoteStickerStep = createStep(
  "quote-sticker",
  async (input: QuoteStickerStepInput, { container }) => {
    const pricing = await loadPricing(container, input.category_ids)
    const result = quoteSticker(
      pricing,
      input.width_in,
      input.height_in,
      input.quantity,
      getQuoteOptions()
    )

    if (!result.ok) {
      // A stable code the storefront maps to translated text.
      throw new MedusaError(MedusaError.Types.INVALID_DATA, result.code)
    }

    return new StepResponse(result)
  }
)
