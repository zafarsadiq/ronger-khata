import { MedusaError, Modules } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { getUploadRules } from "../../lib/sticker-config"

type Input = {
  scope: "artwork" | "proof"
  owner_id: string
  filename: string
  mime_type: string
  size: number
}

// Presigned PUT URL for the private bucket. Type and size are checked here on
// the server; the size is signed, so the storage rejects any other length.
export const createUploadUrlStep = createStep(
  "create-upload-url",
  async (input: Input, { container }) => {
    const rules = getUploadRules()

    if (!rules.mimeTypes.includes(input.mime_type) || input.size > rules.maxBytes) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "FILE_REJECTED")
    }

    const safeName = input.filename.replace(/[^\w.\-]+/g, "_").slice(-80)
    const fileModule = container.resolve(Modules.FILE)
    const result = await fileModule.getUploadFileUrls({
      filename: `${input.scope}/${input.owner_id}/${safeName}`,
      mimeType: input.mime_type,
      access: "private",
      size: input.size,
    })

    return new StepResponse({ url: result.url, key: result.key })
  }
)
