import {
  createWorkflow,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import {
  quoteStickerStep,
  QuoteStickerStepInput,
} from "./steps/quote-sticker"

export const quoteStickerWorkflow = createWorkflow(
  "quote-sticker",
  (input: QuoteStickerStepInput) => {
    return new WorkflowResponse(quoteStickerStep(input))
  }
)
