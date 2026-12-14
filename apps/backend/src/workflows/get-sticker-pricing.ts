import {
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { loadOptionsStep } from "./steps/load-options"
import { loadPricingStep } from "./steps/load-pricing"
import { resolveCustomVariantStep } from "./steps/resolve-custom-variant"

// Effective rate, discount tiers and option choices of one custom product.
export const getStickerPricingWorkflow = createWorkflow(
  "get-sticker-pricing",
  (input: { variant_id: string }) => {
    const variant = resolveCustomVariantStep({ variant_id: input.variant_id })
    const pricing = loadPricingStep(
      transform({ variant }, (d) => ({ category_ids: d.variant.category_ids }))
    )

    const options = loadOptionsStep(
      transform({ variant }, (d) => ({ category_ids: d.variant.category_ids }))
    )

    return new WorkflowResponse(
      transform({ pricing, options }, (d) => ({
        pricing: d.pricing,
        options: d.options,
      }))
    )
  }
)
