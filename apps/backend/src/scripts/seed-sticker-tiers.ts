import { ExecArgs } from "@medusajs/framework/types"
import { replacePricingTiersWorkflow } from "../workflows/replace-pricing-tiers"

// PLACEHOLDER tiers (BDT per sticker). Replace with the owner's real values via
// PUT /admin/sticker-pricing-tiers. Run: npm exec medusa exec ./src/scripts/seed-sticker-tiers.ts
const TYPES = [
  "die-cut", "circle", "holographic", "rectangle", "square", "oval",
  "rounded-corner", "kiss-cut", "sticker-sheet", "bumper", "magnet",
  "glitter", "clear",
]
const TIERS = [
  { min_area: 0, max_area: 4, price: 60 },
  { min_area: 4, max_area: 9, price: 120 },
  { min_area: 9, max_area: 25, price: 260 },
  { min_area: 25, max_area: 64, price: 600 },
  { min_area: 64, max_area: 144.01, price: 1300 },
]

export default async function seedStickerTiers({ container }: ExecArgs) {
  for (const product_type of TYPES) {
    await replacePricingTiersWorkflow(container).run({
      input: { product_type, tiers: TIERS },
    })
  }
}
