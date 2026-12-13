import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { listProofViews } from "../../../lib/proof-view"

// Staff queue: every request with original artwork, all proof versions and the
// conversation. `status` is "awaiting_proof" until the first proof is uploaded.
export async function GET(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) {
  const proof_requests = await listProofViews(req.scope)

  res.json({ proof_requests })
}
