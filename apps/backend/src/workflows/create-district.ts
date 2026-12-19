import {
  createWorkflow,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { createDistrictStep, CreateDistrictInput } from "./steps/create-district"

export const createDistrictWorkflow = createWorkflow(
  "create-district",
  (input: CreateDistrictInput) => {
    return new WorkflowResponse(createDistrictStep(input))
  }
)
