import {
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { quoteQuantityPricesStep } from "./steps/quote-quantity-prices"
import { resolveCustomVariantStep } from "./steps/resolve-custom-variant"

export const quoteQuantityPricesWorkflow = createWorkflow(
  "quote-quantity-prices",
  (input: {
    variant_id: string
    width_in: number
    height_in: number
    options: Record<string, string>
  }) => {
    const variant = resolveCustomVariantStep({ variant_id: input.variant_id })
    const rows = quoteQuantityPricesStep(
      transform({ input, variant }, (d) => ({
        category_ids: d.variant.category_ids,
        width_in: d.input.width_in,
        height_in: d.input.height_in,
        options: d.input.options,
      }))
    )

    return new WorkflowResponse(rows)
  }
)
