import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { STICKER_MODULE } from "../../modules/sticker"
import StickerModuleService from "../../modules/sticker/service"

type Compensation = { created_id: string; superseded_ids: string[] }

// Creates the next proof version and marks earlier ones superseded. This is what
// invalidates a previous approval: only the latest version can ever be approved.
export const createProofVersionStep = createStep(
  "create-proof-version",
  async (
    input: { proof_request_id: string; file_key: string },
    { container }
  ) => {
    const service: StickerModuleService = container.resolve(STICKER_MODULE)
    const [request] = await service.listProofRequests({
      id: input.proof_request_id,
    })

    if (!request?.line_item_id) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, "REQUEST_NOT_FOUND")
    }

    const existing = await service.listProofs(
      { proof_request_id: request.id },
      { order: { version: "DESC" } }
    )

    const superseded_ids: string[] = []
    for (const p of existing.filter((x) => x.is_latest)) {
      await service.updateProofs({
        id: p.id,
        is_latest: false,
        status: "superseded",
      })
      superseded_ids.push(p.id)
    }

    const proof = await service.createProofs({
      proof_request_id: request.id,
      cart_id: request.cart_id,
      line_item_id: request.line_item_id,
      customer_id: request.customer_id,
      file_key: input.file_key,
      version: (existing[0]?.version ?? 0) + 1,
      status: "proof_ready",
      is_latest: true,
    })

    return new StepResponse<typeof proof, Compensation>(proof, {
      created_id: proof.id,
      superseded_ids,
    })
  },
  async (comp, { container }) => {
    if (!comp) {
      return
    }

    const service: StickerModuleService = container.resolve(STICKER_MODULE)
    await service.deleteProofs(comp.created_id)

    for (const id of comp.superseded_ids) {
      await service.updateProofs({ id, is_latest: true, status: "proof_ready" })
    }
  }
)
