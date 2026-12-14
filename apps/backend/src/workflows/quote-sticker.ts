import {
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { quoteStickerStep } from "./steps/quote-sticker"
import { resolveCustomVariantStep } from "./steps/resolve-custom-variant"

export const quoteStickerWorkflow = createWorkflow(
  "quote-sticker",
  (input: {
    variant_id: string
    width_in: number
    height_in: number
    quantity: number
    options: Record<string, string>
  }) => {
    const variant = resolveCustomVariantStep({ variant_id: input.variant_id })
    const quote = quoteStickerStep(
      transform({ input, variant }, (d) => ({
        category_ids: d.variant.category_ids,
        width_in: d.input.width_in,
        height_in: d.input.height_in,
        quantity: d.input.quantity,
        options: d.input.options,
      }))
    )

    return new WorkflowResponse(quote)
  }
)
