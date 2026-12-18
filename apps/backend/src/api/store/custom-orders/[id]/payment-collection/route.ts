import {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { ensureCustomOrderPaymentCollectionWorkflow } from "../../../../../workflows/ensure-custom-order-payment-collection"
import { loadPaymentCollection } from "../../helpers"

// Creates or reuses the order payment collection for the full order total.
export async function POST(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) {
  const { result } = await ensureCustomOrderPaymentCollectionWorkflow(
    req.scope
  ).run({
    input: {
      order_id: req.params.id,
      customer_id: req.auth_context.actor_id,
    },
  })

  const payment_collection = await loadPaymentCollection(
    req.scope,
    result.payment_collection_id
  )

  res.status(200).json({ payment_collection })
}
