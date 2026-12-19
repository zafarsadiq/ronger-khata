import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { listProofViews } from "../../../lib/proof-view"

// Staff queue: every request with original artwork, all proof versions and the
// conversation. `status` is "awaiting_proof" until the first proof is uploaded.
// Pass `order_id` to load only the requests linked to one order.
export async function GET(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) {
  const rawOrderId = req.query.order_id
  const order_id =
    typeof rawOrderId === "string" && rawOrderId.trim().length
      ? rawOrderId.trim()
      : undefined
  const proof_requests = await listProofViews(
    req.scope,
    order_id ? { order_id } : {}
  )

  res.json({ proof_requests })
}
