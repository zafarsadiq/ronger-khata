import {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { uploadProofWorkflow } from "../../../../../workflows/upload-proof"
import { PostProofVersionType } from "../../validators"

// :id is the proof request id. Works for the first proof and for revisions.
export async function POST(
  req: AuthenticatedMedusaRequest<PostProofVersionType>,
  res: MedusaResponse
) {
  const { result } = await uploadProofWorkflow(req.scope).run({
    input: {
      proof_request_id: req.params.id,
      file_key: req.validatedBody.file_key,
      staff_id: req.auth_context.actor_id,
    },
  })

  res.status(201).json({ proof: result })
}
