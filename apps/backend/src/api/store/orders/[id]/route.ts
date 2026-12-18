import {
  MedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { getOrderDetailWorkflow } from "@medusajs/medusa/core-flows"

// Same as the core store order detail route, but always includes order metadata
// so the order-level custom state (awaiting_proof / awaiting_payment / paid) is
// readable through the existing store order API. The allowFields("metadata")
// middleware only permits the field; on its own the core route still omits
// metadata unless the caller asks for it, so this override is still required.
export async function GET(
  req: MedusaRequest,
  res: MedusaResponse
) {
  const fields = req.queryConfig?.fields ?? ["id", "metadata"]
  const withMetadata = fields.includes("metadata")
    ? fields
    : [...fields, "metadata"]

  const workflow = getOrderDetailWorkflow(req.scope)
  const { result } = await workflow.run({
    input: {
      fields: withMetadata,
      order_id: req.params.id,
      filters: {
        is_draft_order: false,
      },
    },
  })

  res.status(200).json({ order: result })
}
