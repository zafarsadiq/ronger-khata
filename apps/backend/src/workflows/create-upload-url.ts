import {
  createWorkflow,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { createUploadUrlStep } from "./steps/create-upload-url"

export const createUploadUrlWorkflow = createWorkflow(
  "create-upload-url",
  (input: {
    scope: "artwork" | "proof"
    owner_id: string
    filename: string
    mime_type: string
    size: number
  }) => {
    return new WorkflowResponse(createUploadUrlStep(input))
  }
)
