import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { STICKER_MODULE } from "../../modules/sticker"
import StickerModuleService from "../../modules/sticker/service"

type Input = {
  proof_id: string
  status: "proof_ready" | "changes_requested" | "approved"
  approved_by?: string
}

export const setProofStatusStep = createStep(
  "set-proof-status",
  async (input: Input, { container }) => {
    const service: StickerModuleService = container.resolve(STICKER_MODULE)
    const before = await service.retrieveProof(input.proof_id)
    const approvedAt = input.status === "approved" ? new Date() : null

    const updated = await service.updateProofs({
      id: input.proof_id,
      status: input.status,
      approved_at: approvedAt,
      approved_by: input.status === "approved" ? input.approved_by : null,
    })

    return new StepResponse(updated, {
      id: before.id,
      status: before.status,
      approved_at: before.approved_at,
      approved_by: before.approved_by,
    })
  },
  async (prev, { container }) => {
    if (!prev) {
      return
    }

    const service: StickerModuleService = container.resolve(STICKER_MODULE)
    await service.updateProofs(prev)
  }
)
