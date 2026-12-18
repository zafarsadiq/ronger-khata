import {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { createCustomOrderPaymentSessionWorkflow } from "../../../../../workflows/create-custom-order-payment-session"
import {
  findPaymentSession,
  loadPaymentCollection,
} from "../../helpers"
import { PostCustomOrderPaymentSessionType } from "../../validators"

// Ensures the payment collection and creates a payment session with the
// region provider chosen by the customer.
export async function POST(
  req: AuthenticatedMedusaRequest<PostCustomOrderPaymentSessionType>,
  res: MedusaResponse
) {
  const { result } = await createCustomOrderPaymentSessionWorkflow(
    req.scope
  ).run({
    input: {
      order_id: req.params.id,
      customer_id: req.auth_context.actor_id,
      provider_id: req.validatedBody.provider_id,
      data: req.validatedBody.data,
    },
  })

  const payment_collection = await loadPaymentCollection(
    req.scope,
    result.payment_collection_id
  )

  res.status(200).json({
    payment_collection,
    payment_session: findPaymentSession(
      payment_collection,
      result.payment_session_id
    ),
  })
}
