import {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { listProofViews } from "../../../lib/proof-view"

// A customer sees only their own requests, proofs and conversations.
export async function GET(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) {
  const proof_requests = await listProofViews(req.scope, {
    customer_id: req.auth_context.actor_id,
  })

  res.json({ proof_requests })
}
