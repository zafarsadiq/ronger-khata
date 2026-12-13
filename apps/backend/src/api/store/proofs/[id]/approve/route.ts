import {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { approveProofWorkflow } from "../../../../../workflows/approve-proof"

export async function POST(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) {
  const { result } = await approveProofWorkflow(req.scope).run({
    input: {
      proof_id: req.params.id,
      customer_id: req.auth_context.actor_id,
    },
  })

  res.json({ proof: result })
}
