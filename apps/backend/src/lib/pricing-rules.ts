import { MedusaContainer } from "@medusajs/framework/types"
import { STICKER_MODULE } from "../modules/sticker"
import StickerModuleService from "../modules/sticker/service"
import { DiscountTier, PricingInput, resolvePricing } from "./pricing"

/** Tiers are stored as { items: [...] } in the json column. */
export function unpackTiers(raw: unknown): DiscountTier[] | null {
  const items = (raw as { items?: DiscountTier[] } | null)?.items

  return Array.isArray(items) ? items : null
}

// Effective pricing for a product: its category override (if any) on top of the
// global rule.
export async function loadPricing(
  container: MedusaContainer,
  categoryIds: string[]
): Promise<PricingInput | null> {
  const service: StickerModuleService = container.resolve(STICKER_MODULE)
  const [globalRule] = await service.listPricingRules({ category_id: null })
  const overrides = categoryIds.length
    ? await service.listPricingRules(
        { category_id: categoryIds },
        { order: { created_at: "ASC" } }
      )
    : []
  const cast = (r: { category_id: string | null; rate_per_sq_in: number | null; tiers: unknown }) => ({
    category_id: r.category_id,
    rate_per_sq_in: r.rate_per_sq_in,
    tiers: unpackTiers(r.tiers),
  })

  return resolvePricing(globalRule ? cast(globalRule) : null, overrides.map(cast))
}
