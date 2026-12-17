import {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { completeCustomCartWorkflow } from "../../../../workflows/complete-custom-cart"
import { PostCompleteCustomCartType } from "../validators"

// Places a Custom Order (any cart containing a Custom Sticker) without
// collecting payment. Regular carts continue through the standard complete-cart
// path.
export async function POST(
  req: AuthenticatedMedusaRequest<PostCompleteCustomCartType>,
  res: MedusaResponse
) {
  const { result } = await completeCustomCartWorkflow(req.scope).run({
    input: {
      cart_id: req.validatedBody.cart_id,
      customer_id: req.auth_context.actor_id,
    },
  })

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data: orders } = await query.graph({
    entity: "order",
    fields: [
      "id",
      "display_id",
      "status",
      "payment_status",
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
      "shipping_methods.metadata",
      "shipping_address.*",
      "billing_address.*",
    ],
    filters: { id: result.id },
  })

  res.status(200).json({
    type: "order",
    order: orders[0],
  })
}
