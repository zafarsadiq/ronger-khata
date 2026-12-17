import { uploadFilesWorkflow } from "@medusajs/medusa/core-flows"
import {
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { validateUploadStep } from "./steps/validate-upload"

type Input = {
  scope: "artwork" | "proof"
  owner_id: string
  filename: string
  mime_type: string
  size: number
  content: string
}

// Stores an uploaded file privately through the configured file provider.
export const uploadFileWorkflow = createWorkflow(
  "upload-file",
  (input: Input) => {
    const key = validateUploadStep({
      scope: input.scope,
      owner_id: input.owner_id,
      filename: input.filename,
      mime_type: input.mime_type,
      size: input.size,
    })

    const files = transform({ input, key }, (d) => ({
      files: [
        {
          filename: d.key,
          mimeType: d.input.mime_type,
          content: d.input.content,
          access: "private" as const,
        },
      ],
    }))
    const uploaded = uploadFilesWorkflow.runAsStep({ input: files })

    return new WorkflowResponse(
      transform({ uploaded }, (d) => ({ key: d.uploaded[0].id }))
    )
  }
)
