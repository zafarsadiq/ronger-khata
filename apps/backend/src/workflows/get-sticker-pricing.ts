import {
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { loadPricingStep } from "./steps/load-pricing"
import { resolveCustomVariantStep } from "./steps/resolve-custom-variant"

// Effective rate and discount tiers for one custom product, for the storefront.
export const getStickerPricingWorkflow = createWorkflow(
  "get-sticker-pricing",
  (input: { variant_id: string }) => {
    const variant = resolveCustomVariantStep({ variant_id: input.variant_id })
    const pricing = loadPricingStep(
      transform({ variant }, (d) => ({ category_ids: d.variant.category_ids }))
    )

    return new WorkflowResponse(pricing)
  }
)
