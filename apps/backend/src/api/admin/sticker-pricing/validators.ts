import { z } from "@medusajs/framework/zod"

const Tier = z.object({
  min_qty: z.number().int().min(1),
  max_qty: z.number().int().min(1).nullable(),
  discount_pct: z.number().min(0).max(100),
})

// category_id null or missing = the global rule. For a category override,
// a null rate or tiers means "inherit the global value".
export const PutPricingRule = z.object({
  category_id: z.string().nullable().default(null),
  rate_per_sq_in: z.number().positive().nullable().default(null),
  tiers: z.array(Tier).nullable().default(null),
})
export type PutPricingRuleType = z.infer<typeof PutPricingRule>
