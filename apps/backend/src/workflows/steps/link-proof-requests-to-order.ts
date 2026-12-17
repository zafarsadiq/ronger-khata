import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { CustomOrderState } from "../../lib/custom-order"
import { STICKER_MODULE } from "../../modules/sticker"
import StickerModuleService from "../../modules/sticker/service"
import { CustomCartProofRequest } from "./prepare-custom-cart"

type Input = {
  order_id: string
  proof_requests: CustomCartProofRequest[]
  custom_order_state: CustomOrderState
}

type Compensation = {
  audit_ids: string[]
  previous: Array<{ id: string; order_id: string | null }>
}

// Links every custom item's Proof Request to the new order and records the
// placement as its own audit event (never as payment).
export const linkProofRequestsToOrderStep = createStep(
  "link-proof-requests-to-order",
  async (input: Input, { container }) => {
    const service: StickerModuleService = container.resolve(STICKER_MODULE)
    const auditIds: string[] = []
    const previous: Array<{ id: string; order_id: string | null }> = []

    for (const { proof_request_id, line_item_id } of input.proof_requests) {
      const [request] = await service.listProofRequests({
        id: proof_request_id,
      })
      previous.push({ id: proof_request_id, order_id: request?.order_id ?? null })

      await service.updateProofRequests({
        id: proof_request_id,
        order_id: input.order_id,
      })

      const audit = await service.createAuditLogs({
        entity: "proof_request",
        entity_id: proof_request_id,
        action: "order_placed",
        actor_id: "system",
        data: {
          order_id: input.order_id,
          line_item_id,
          custom_order_state: input.custom_order_state,
        },
      })
      auditIds.push(audit.id)
    }

    return new StepResponse<void, Compensation>(undefined, {
      audit_ids: auditIds,
      previous,
    })
  },
  async (compensation, { container }) => {
    if (!compensation) {
      return
    }

    const service: StickerModuleService = container.resolve(STICKER_MODULE)

    if (compensation.audit_ids.length) {
      await service.deleteAuditLogs(compensation.audit_ids)
    }

    for (const request of compensation.previous) {
      await service.updateProofRequests({
        id: request.id,
        order_id: request.order_id,
      })
    }
  }
)
