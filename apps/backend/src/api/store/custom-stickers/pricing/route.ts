import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { getStickerPricingWorkflow } from "../../../../workflows/get-sticker-pricing"

// Public: effective rate per square inch, quantity-discount tiers and options.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const variantId = req.query.variant_id as string | undefined

  if (!variantId) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "variant_id is required")
  }

  const { result } = await getStickerPricingWorkflow(req.scope).run({
    input: { variant_id: variantId },
  })

  res.json(result)
}
