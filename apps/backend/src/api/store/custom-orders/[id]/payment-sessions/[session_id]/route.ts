import {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { updateCustomOrderPaymentSessionWorkflow } from "../../../../../../workflows/update-custom-order-payment-session"
import {
  findPaymentSession,
  loadPaymentCollection,
} from "../../../helpers"
import { PostCustomOrderPaymentSessionClientDataType } from "../../../validators"

// Merges client-side payment data into the order's payment session.
export async function POST(
  req: AuthenticatedMedusaRequest<PostCustomOrderPaymentSessionClientDataType>,
  res: MedusaResponse
) {
  const { result } = await updateCustomOrderPaymentSessionWorkflow(
    req.scope
  ).run({
    input: {
      order_id: req.params.id,
      customer_id: req.auth_context.actor_id,
      payment_session_id: req.params.session_id,
      client_data: req.validatedBody.client_data,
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
