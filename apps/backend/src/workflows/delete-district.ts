import {
  createWorkflow,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { deleteDistrictStep } from "./steps/delete-district"

export const deleteDistrictWorkflow = createWorkflow(
  "delete-district",
  (input: { id: string }) => {
    return new WorkflowResponse(deleteDistrictStep(input))
  }
)
