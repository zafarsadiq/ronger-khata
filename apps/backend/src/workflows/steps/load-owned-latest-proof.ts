import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { STICKER_MODULE } from "../../modules/sticker"
import StickerModuleService from "../../modules/sticker/service"

// Ownership and version check shared by every customer action on a proof.
// A foreign proof looks like a missing one; an old version is a conflict.
export const loadOwnedLatestProofStep = createStep(
  "load-owned-latest-proof",
  async (
    input: { proof_id: string; customer_id: string },
    { container }
  ) => {
    const service: StickerModuleService = container.resolve(STICKER_MODULE)
    const [proof] = await service.listProofs({ id: input.proof_id })

    if (!proof || proof.customer_id !== input.customer_id) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, "PROOF_NOT_FOUND")
    }

    if (!proof.is_latest) {
      throw new MedusaError(MedusaError.Types.CONFLICT, "OUTDATED_PROOF")
    }

    return new StepResponse(proof)
  }
)
