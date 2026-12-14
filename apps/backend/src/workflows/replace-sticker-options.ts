import {
  createWorkflow,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import {
  replaceStickerOptionsStep,
  ReplaceStickerOptionsInput,
} from "./steps/replace-sticker-options"

export const replaceStickerOptionsWorkflow = createWorkflow(
  "replace-sticker-options",
  (input: ReplaceStickerOptionsInput) => {
    return new WorkflowResponse(replaceStickerOptionsStep(input))
  }
)
