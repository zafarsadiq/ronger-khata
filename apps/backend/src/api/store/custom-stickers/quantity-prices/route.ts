import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { quoteQuantityPricesWorkflow } from "../../../../workflows/quote-quantity-prices"
import { PostQuantityPricesType } from "../validators"

// Public: price of every preset quantity for the chosen size and options.
export async function POST(
  req: MedusaRequest<PostQuantityPricesType>,
  res: MedusaResponse
) {
  const { result } = await quoteQuantityPricesWorkflow(req.scope).run({
    input: req.validatedBody,
  })

  res.json({ rows: result })
}
