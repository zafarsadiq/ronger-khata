import {
  createWorkflow,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { updateDistrictStep, UpdateDistrictInput } from "./steps/update-district"

export const updateDistrictWorkflow = createWorkflow(
  "update-district",
  (input: UpdateDistrictInput) => {
    return new WorkflowResponse(updateDistrictStep(input))
  }
)
