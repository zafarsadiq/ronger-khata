import {
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import {
  CustomOrderState,
  PROOF_UPLOAD_BLOCKED_ORDER_PAID,
  proofRevisionOrderEffect,
  readCustomOrderState,
} from "../../lib/custom-order"
import { STICKER_MODULE } from "../../modules/sticker"
import StickerModuleService from "../../modules/sticker/service"

export type ProofUploadOrderGuard = {
  should_revert: boolean
  order_id: string | null
  customer_id: string | null
  from_state: CustomOrderState | null
  to_state: CustomOrderState | null
  metadata: Record<string, unknown> | null
}

const NO_REVERSION: ProofUploadOrderGuard = {
  should_revert: false,
  order_id: null,
  customer_id: null,
  from_state: null,
  to_state: null,
  metadata: null,
}

// Runs before the new proof version is created. A Proof Revision on a paid
// order is rejected with a stable code; on an Awaiting Payment order it later
// returns the order to Awaiting Proof. Creating the new version already
// supersedes the previous one, so the old approval stops counting.
export const guardProofUploadStep = createStep(
  "guard-proof-upload",
  async (input: { proof_request_id: string }, { container }) => {
    const service: StickerModuleService = container.resolve(STICKER_MODULE)
    const query = container.resolve(ContainerRegistrationKeys.QUERY)

    const [request] = await service.listProofRequests({
      id: input.proof_request_id,
    })

    if (!request?.line_item_id) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, "REQUEST_NOT_FOUND")
    }

    if (!request.order_id) {
      return new StepResponse<ProofUploadOrderGuard>(NO_REVERSION)
    }

    const { data: orders } = await query.graph({
      entity: "order",
      fields: ["id", "metadata", "customer_id"],
      filters: { id: request.order_id },
    })
    const order = orders[0]

    if (!order) {
      return new StepResponse<ProofUploadOrderGuard>(NO_REVERSION)
    }

    const currentState = readCustomOrderState(order.metadata)
    const effect = proofRevisionOrderEffect(currentState)

    if (effect === "reject") {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        PROOF_UPLOAD_BLOCKED_ORDER_PAID
      )
    }

    if (effect === "revert_to_awaiting_proof") {
      return new StepResponse<ProofUploadOrderGuard>({
        should_revert: true,
        order_id: order.id,
        customer_id: (order.customer_id as string | null) ?? null,
        from_state: "awaiting_payment",
        to_state: "awaiting_proof",
        metadata: (order.metadata ?? {}) as Record<string, unknown>,
      })
    }

    return new StepResponse<ProofUploadOrderGuard>(NO_REVERSION)
  }
)
