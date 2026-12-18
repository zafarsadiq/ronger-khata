import {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { getOrderDetailWorkflow } from "@medusajs/medusa/core-flows"
import { payCustomOrderWorkflow } from "../../../../../workflows/pay-custom-order"
import { PostCustomOrderPayType } from "../../validators"

// Authorizes and captures payment for the existing order, recording the
// payment transaction and moving it to paid on capture.
export async function POST(
  req: AuthenticatedMedusaRequest<PostCustomOrderPayType>,
  res: MedusaResponse
) {
  const { result } = await payCustomOrderWorkflow(req.scope).run({
    input: {
      order_id: req.params.id,
      customer_id: req.auth_context.actor_id,
      payment_session_id: req.validatedBody.payment_session_id,
    },
  })

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  let payment = null

  if (result.payment_id) {
    const { data: payments } = await query.graph({
      entity: "payment",
      fields: [
        "id",
        "amount",
        "currency_code",
        "provider_id",
        "captured_at",
        "canceled_at",
        "payment_session_id",
        "payment_collection_id",
        "captures.id",
        "captures.amount",
        "captures.raw_amount",
        "captures.created_at",
      ],
      filters: { id: result.payment_id },
    })

    payment = payments[0] ?? null
  }

  const { result: order } = await getOrderDetailWorkflow(req.scope).run({
    input: {
      order_id: req.params.id,
      fields: [
        "id",
        "display_id",
        "status",
        "email",
        "currency_code",
        "total",
        "subtotal",
        "tax_total",
        "discount_total",
        "shipping_total",
        "metadata",
        "created_at",
        "items.id",
        "items.title",
        "items.quantity",
        "items.unit_price",
        "items.metadata",
        "shipping_methods.id",
        "shipping_methods.name",
        "shipping_methods.amount",
      ],
      filters: {
        is_draft_order: false,
      },
    },
  })

  res.status(200).json({
    order,
    payment,
    payment_session: result.payment_session,
    status: result.status,
  })
}
