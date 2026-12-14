import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { STICKER_MODULE } from "../../modules/sticker"
import StickerModuleService from "../../modules/sticker/service"

type Input = {
  cart_id: string
  customer_id: string
  product_type: string
  width_in: number
  height_in: number
  quantity: number
  quoted_total: number
  artwork_key: string
  artwork_filename?: string
  options: Record<string, unknown>
}

export const createProofRequestStep = createStep(
  "create-proof-request",
  async (input: Input, { container }) => {
    const service: StickerModuleService = container.resolve(STICKER_MODULE)
    const request = await service.createProofRequests({
      ...input,
      artwork_filename: input.artwork_filename ?? null,
    })

    return new StepResponse(request, request.id)
  },
  async (id, { container }) => {
    if (!id) {
      return
    }

    const service: StickerModuleService = container.resolve(STICKER_MODULE)
    await service.deleteProofRequests(id)
  }
)
