import { ExecArgs } from "@medusajs/framework/types"
import { upsertPricingRuleWorkflow } from "../workflows/upsert-pricing-rule"

// Example global rule: BDT per square inch with quantity discounts.
// Replace with the owner's values via PUT /admin/sticker-pricing.
// Run: npm exec medusa exec ./src/scripts/seed-sticker-pricing.ts
export default async function seedStickerPricing({ container }: ExecArgs) {
  await upsertPricingRuleWorkflow(container).run({
    input: {
      category_id: null,
      rate_per_sq_in: 2.5,
      tiers: [
        { min_qty: 1, max_qty: 100, discount_pct: 0 },
        { min_qty: 101, max_qty: 300, discount_pct: 10 },
        { min_qty: 301, max_qty: 500, discount_pct: 20 },
        { min_qty: 501, max_qty: null, discount_pct: 30 },
      ],
    },
  })
}
