import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { STICKER_MODULE } from "../../modules/sticker"
import StickerModuleService from "../../modules/sticker/service"

type Input = {
  proof_request_id: string
  proof_id?: string
  author_type: "customer" | "staff"
  author_id: string
  body: string
}

export const createProofMessageStep = createStep(
  "create-proof-message",
  async (input: Input, { container }) => {
    const service: StickerModuleService = container.resolve(STICKER_MODULE)
    const message = await service.createProofMessages(input)

    return new StepResponse(message, message.id)
  },
  async (id, { container }) => {
    if (!id) {
      return
    }

    const service: StickerModuleService = container.resolve(STICKER_MODULE)
    await service.deleteProofMessages(id)
  }
)
