import { addToCartWorkflow } from "@medusajs/medusa/core-flows"
import {
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { assertCartAccessStep } from "./steps/assert-cart-access"
import { createProofRequestStep } from "./steps/create-proof-request"
import { linkRequestToLineItemStep } from "./steps/link-request-to-line-item"
import { quoteStickerStep } from "./steps/quote-sticker"
import { resolveCustomVariantStep } from "./steps/resolve-custom-variant"
import { validateArtworkKeyStep } from "./steps/validate-artwork-key"
import { writeAuditLogStep } from "./steps/write-audit-log"

export type AddCustomStickerToCartInput = {
  cart_id: string
  customer_id: string
  variant_id: string
  width_in: number
  height_in: number
  quantity: number
  artwork_key: string
  artwork_filename?: string
  options: Record<string, string>
}

// Submitting a custom sticker: price it on the server, create the proof request
// ("awaiting proof"), and put the line item in the cart with the configuration
// in its metadata. The client never supplies a price.
export const addCustomStickerToCartWorkflow = createWorkflow(
  "add-custom-sticker-to-cart",
  (input: AddCustomStickerToCartInput) => {
    assertCartAccessStep({
      cart_id: input.cart_id,
      customer_id: input.customer_id,
    })
    validateArtworkKeyStep({
      artwork_key: input.artwork_key,
      customer_id: input.customer_id,
    })

    const variant = resolveCustomVariantStep({ variant_id: input.variant_id })

    const quoteInput = transform({ input, variant }, (d) => ({
      category_ids: d.variant.category_ids,
      width_in: d.input.width_in,
      height_in: d.input.height_in,
      quantity: d.input.quantity,
      options: d.input.options,
    }))
    const quote = quoteStickerStep(quoteInput)

    const requestInput = transform({ input, variant, quote }, (d) => ({
      cart_id: d.input.cart_id,
      customer_id: d.input.customer_id,
      product_type: d.variant.product_title,
      width_in: d.input.width_in,
      height_in: d.input.height_in,
      quantity: d.input.quantity,
      quoted_total: d.quote.total,
      artwork_key: d.input.artwork_key,
      artwork_filename: d.input.artwork_filename,
      options: d.quote.options,
    }))
    const request = createProofRequestStep(requestInput)

    const cartInput = transform({ input, variant, quote, request }, (d) => ({
      cart_id: d.input.cart_id,
      items: [
        {
          variant_id: d.input.variant_id,
          quantity: d.input.quantity,
          // Per-sticker price from rate x area, less the quantity discount.
          unit_price: d.quote.unit_price,
          metadata: {
            custom: true,
            proof_request_id: d.request.id,
            product_title: d.variant.product_title,
            rate_per_sq_in: d.quote.rate_per_sq_in,
            discount_pct: d.quote.discount_pct,
            surcharge_pct: d.quote.surcharge_pct,
            options: d.quote.options,
            width_in: d.input.width_in,
            height_in: d.input.height_in,
            area_sq_in: d.quote.area,
            artwork_key: d.input.artwork_key,
            artwork_filename: d.input.artwork_filename ?? null,
          },
        },
      ],
    }))
    addToCartWorkflow.runAsStep({ input: cartInput })

    const linkInput = transform({ input, request }, (d) => ({
      cart_id: d.input.cart_id,
      proof_request_id: d.request.id,
    }))
    linkRequestToLineItemStep(linkInput)

    const auditInput = transform({ input, request, quote }, (d) => ({
      entity: "proof_request",
      entity_id: d.request.id,
      action: "submitted",
      actor_id: d.input.customer_id,
      data: { total: d.quote.total, quantity: d.input.quantity },
    }))
    writeAuditLogStep(auditInput)

    return new WorkflowResponse(
      transform({ request, quote }, (d) => ({
        proof_request_id: d.request.id,
        quote: d.quote,
      }))
    )
  }
)
