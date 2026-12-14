import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { loadOptions } from "../../lib/option-rules"
import { selectOptions } from "../../lib/options"
import { quoteQuantities } from "../../lib/pricing"
import { loadPricing } from "../../lib/pricing-rules"
import { getQuantityPresets, getQuoteOptions } from "../../lib/sticker-config"

export type QuoteQuantityPricesInput = {
  category_ids: string[]
  width_in: number
  height_in: number
  options: Record<string, string>
}

// Prices every preset quantity for the same size and options, so the customer
// sees total and per-sticker price for each before choosing.
export const quoteQuantityPricesStep = createStep(
  "quote-quantity-prices",
  async (input: QuoteQuantityPricesInput, { container }) => {
    const [pricing, resolved] = await Promise.all([
      loadPricing(container, input.category_ids),
      loadOptions(container, input.category_ids),
    ])
    const selection = selectOptions(resolved, input.options)

    if (!selection.ok) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, selection.code)
    }

    const result = quoteQuantities(
      pricing,
      input.width_in,
      input.height_in,
      getQuantityPresets(),
      getQuoteOptions(),
      selection.surcharge_pct
    )

    if (!result.ok) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, result.code)
    }

    return new StepResponse(result.rows)
  }
)
