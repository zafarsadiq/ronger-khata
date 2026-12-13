import {
  createWorkflow,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import {
  upsertPricingRuleStep,
  UpsertPricingRuleInput,
} from "./steps/upsert-pricing-rule"

export const upsertPricingRuleWorkflow = createWorkflow(
  "upsert-pricing-rule",
  (input: UpsertPricingRuleInput) => {
    return new WorkflowResponse(upsertPricingRuleStep(input))
  }
)
