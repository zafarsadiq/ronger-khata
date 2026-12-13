import { z } from "@medusajs/framework/zod"

export const PutPricingTiers = z.object({
  product_type: z.string().min(1),
  tiers: z.array(
    z.object({
      min_area: z.number().min(0),
      max_area: z.number().positive(),
      price: z.number().min(0),
    })
  ),
})
export type PutPricingTiersType = z.infer<typeof PutPricingTiers>
