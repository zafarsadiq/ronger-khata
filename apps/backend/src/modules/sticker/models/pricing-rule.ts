import { model } from "@medusajs/framework/utils"

// Pricing is a rate per square inch plus quantity-discount tiers.
// One global rule has `category_id = null`. A category rule overrides the global
// one; a null `rate_per_sq_in` or `tiers` on it means "inherit the global value".
const PricingRule = model.define("pricing_rule", {
  id: model.id().primaryKey(),
  category_id: model.text().index().nullable(),
  rate_per_sq_in: model.float().nullable(),
  // [{ min_qty, max_qty | null, discount_pct }]
  tiers: model.json().nullable(),
})

export default PricingRule
