import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { selectOptions } from "../../lib/options"
import { loadOptions } from "../../lib/option-rules"
import { quoteSticker } from "../../lib/pricing"
import { loadPricing } from "../../lib/pricing-rules"
import { getQuoteOptions } from "../../lib/sticker-config"

export type QuoteStickerStepInput = {
  category_ids: string[]
  width_in: number
  height_in: number
  quantity: number
  options: Record<string, string>
}

export const quoteStickerStep = createStep(
  "quote-sticker",
  async (input: QuoteStickerStepInput, { container }) => {
    const [pricing, resolved] = await Promise.all([
      loadPricing(container, input.category_ids),
      loadOptions(container, input.category_ids),
    ])
    const selection = selectOptions(resolved, input.options)

    if (!selection.ok) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, selection.code)
    }

    const result = quoteSticker(
      pricing,
      input.width_in,
      input.height_in,
      input.quantity,
      getQuoteOptions(),
      selection.surcharge_pct
    )

    if (!result.ok) {
      // A stable code the storefront maps to translated text.
      throw new MedusaError(MedusaError.Types.INVALID_DATA, result.code)
    }

    return new StepResponse({ ...result, options: selection.chosen })
  }
)
