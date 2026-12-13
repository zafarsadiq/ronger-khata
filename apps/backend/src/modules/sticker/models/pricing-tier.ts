import { model } from "@medusajs/framework/utils"

// One row per tier for each custom product type (for example "die-cut").
// Area ranges are half-open: [min_area, max_area), in square inches.
const PricingTier = model.define("pricing_tier", {
  id: model.id().primaryKey(),
  product_type: model.text().index(),
  min_area: model.float(),
  max_area: model.float(),
  // Unit price (per sticker) in the store currency's major unit.
  price: model.float(),
  position: model.number().default(0),
})

export default PricingTier
