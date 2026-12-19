import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { getUploadRules } from "../../lib/sticker-config"

type Input = {
  scope: "artwork" | "proof"
  owner_id: string
  filename: string
  mime_type: string
  size: number
}

// Type and size are checked here on the server before the file is stored.
// Staff proof uploads are intentionally unrestricted: only customer artwork is
// held to the configured limits.
export const validateUploadStep = createStep(
  "validate-upload",
  async (input: Input) => {
    if (input.scope === "artwork") {
      const rules = getUploadRules()

      if (
        !rules.mimeTypes.includes(input.mime_type) ||
        input.size > rules.maxBytes
      ) {
        throw new MedusaError(MedusaError.Types.INVALID_DATA, "FILE_REJECTED")
      }
    }

    const safeName = input.filename.replace(/[^\w.\-]+/g, "_").slice(-80)

    return new StepResponse(`${input.scope}/${input.owner_id}/${safeName}`)
  }
)
