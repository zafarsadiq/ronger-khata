import {
  createWorkflow,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { deletePricingRuleStep } from "./steps/delete-pricing-rule"

export const deletePricingRuleWorkflow = createWorkflow(
  "delete-pricing-rule",
  (input: { id: string }) => {
    return new WorkflowResponse(deletePricingRuleStep(input))
  }
)
