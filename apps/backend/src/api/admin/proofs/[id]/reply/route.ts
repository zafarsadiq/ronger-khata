import {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { STICKER_MODULE } from "../../../../../modules/sticker"
import StickerModuleService from "../../../../../modules/sticker/service"
import { replyToProofWorkflow } from "../../../../../workflows/reply-to-proof"
import { PostProofReplyType } from "../../validators"

export async function POST(
  req: AuthenticatedMedusaRequest<PostProofReplyType>,
  res: MedusaResponse
) {
  const service: StickerModuleService = req.scope.resolve(STICKER_MODULE)
  const [request] = await service.listProofRequests({ id: req.params.id })

  if (!request) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, "REQUEST_NOT_FOUND")
  }

  const { result } = await replyToProofWorkflow(req.scope).run({
    input: {
      proof_request_id: request.id,
      customer_id: request.customer_id,
      staff_id: req.auth_context.actor_id,
      body: req.validatedBody.body,
    },
  })

  res.status(201).json({ message: result })
}
