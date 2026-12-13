import {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { submitProofFeedbackWorkflow } from "../../../../../workflows/submit-proof-feedback"
import { PostProofFeedbackType } from "../../validators"

export async function POST(
  req: AuthenticatedMedusaRequest<PostProofFeedbackType>,
  res: MedusaResponse
) {
  const { result } = await submitProofFeedbackWorkflow(req.scope).run({
    input: {
      proof_id: req.params.id,
      customer_id: req.auth_context.actor_id,
      body: req.validatedBody.body,
    },
  })

  res.json({ message: result })
}
