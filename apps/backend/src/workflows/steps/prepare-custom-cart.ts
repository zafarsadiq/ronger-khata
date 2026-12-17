import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { MedusaError } from "@medusajs/framework/utils"
import { CUSTOM_CART_REQUIRED, PROOF_REQUEST_MISSING, resolveCustomOrderState, CustomOrderState } from "../../lib/custom-order"
import { STICKER_MODULE } from "../../modules/sticker"
import StickerModuleService from "../../modules/sticker/service"

type Input = { cart: Record<string, any> }

export type CustomCartProofRequest = {
  line_item_id: string
  proof_request_id: string
}

export type PrepareCustomCartOutput = {
  custom_order_state: CustomOrderState
  proof_requests: CustomCartProofRequest[]
}

// Validates the dedicated flow is only used for carts with a Custom Sticker,
// resolves the initial order state from the latest proofs and collects the
// Proof Requests to link to the order.
export const prepareCustomCartStep = createStep(
  "prepare-custom-cart",
  async (input: Input, { container }) => {
    const service: StickerModuleService = container.resolve(STICKER_MODULE)
    const customItems = (input.cart.items ?? []).filter(
      (item: Record<string, any>) => item?.metadata?.custom === true
    )

    if (!customItems.length) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        CUSTOM_CART_REQUIRED
      )
    }

    const proofRequests: CustomCartProofRequest[] = customItems.map(
      (item: Record<string, any>) => {
        const proofRequestId = item.metadata?.proof_request_id as
          | string
          | undefined

        if (!proofRequestId) {
          throw new MedusaError(
            MedusaError.Types.UNEXPECTED_STATE,
            PROOF_REQUEST_MISSING
          )
        }

        return {
          line_item_id: item.id,
          proof_request_id: proofRequestId,
        }
      }
    )

    const latestStatuses = await Promise.all(
      proofRequests.map(async ({ proof_request_id }) => {
        const [latest] = await service.listProofs({
          proof_request_id,
          is_latest: true,
        })

        return latest?.status ?? null
      })
    )

    return new StepResponse<PrepareCustomCartOutput>({
      custom_order_state: resolveCustomOrderState(latestStatuses),
      proof_requests: proofRequests,
    })
  }
)
