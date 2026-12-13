import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { loadPricing } from "../../lib/pricing-rules"

export const loadPricingStep = createStep(
  "load-pricing",
  async (input: { category_ids: string[] }, { container }) => {
    return new StepResponse(await loadPricing(container, input.category_ids))
  }
)
