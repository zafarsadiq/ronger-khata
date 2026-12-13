import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { quoteStickerWorkflow } from "../../../../workflows/quote-sticker"
import { PostQuoteType } from "../validators"

export async function POST(
  req: MedusaRequest<PostQuoteType>,
  res: MedusaResponse
) {
  const { result } = await quoteStickerWorkflow(req.scope).run({
    input: req.validatedBody,
  })

  res.json({ quote: result })
}
