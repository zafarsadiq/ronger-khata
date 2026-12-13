import {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { addCustomStickerToCartWorkflow } from "../../../../workflows/add-custom-sticker-to-cart"
import { PostCartItemType } from "../validators"

export async function POST(
  req: AuthenticatedMedusaRequest<PostCartItemType>,
  res: MedusaResponse
) {
  const { result } = await addCustomStickerToCartWorkflow(req.scope).run({
    input: {
      ...req.validatedBody,
      customer_id: req.auth_context.actor_id,
    },
  })

  res.status(201).json(result)
}
