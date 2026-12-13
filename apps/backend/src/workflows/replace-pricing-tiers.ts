import {
  createWorkflow,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { PricingTierInput } from "../lib/pricing"
import { replacePricingTiersStep } from "./steps/replace-pricing-tiers"

export const replacePricingTiersWorkflow = createWorkflow(
  "replace-pricing-tiers",
  (input: { product_type: string; tiers: PricingTierInput[] }) => {
    return new WorkflowResponse(replacePricingTiersStep(input))
  }
)
