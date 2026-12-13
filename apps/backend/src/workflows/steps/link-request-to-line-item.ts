import {
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { STICKER_MODULE } from "../../modules/sticker"
import StickerModuleService from "../../modules/sticker/service"

// The line item's id only exists after addToCartWorkflow ran, so find it through
// the `proof_request_id` placed in its metadata and store it on the request.
export const linkRequestToLineItemStep = createStep(
  "link-request-to-line-item",
  async (
    input: { cart_id: string; proof_request_id: string },
    { container }
  ) => {
    const query = container.resolve(ContainerRegistrationKeys.QUERY)
    const { data } = await query.graph({
      entity: "cart",
      fields: ["id", "items.id", "items.metadata"],
      filters: { id: input.cart_id },
    })

    const item = data[0]?.items?.find(
      (i: { metadata?: Record<string, unknown> | null } | null | undefined) =>
        i?.metadata?.proof_request_id === input.proof_request_id
    )

    if (!item) {
      throw new MedusaError(MedusaError.Types.UNEXPECTED_STATE, "LINE_ITEM_LOST")
    }

    const service: StickerModuleService = container.resolve(STICKER_MODULE)
    await service.updateProofRequests({
      id: input.proof_request_id,
      line_item_id: item.id,
    })

    return new StepResponse({ line_item_id: item.id })
  }
)
