export type PricingTierInput = {
  min_area: number
  max_area: number
  price: number
}

export type QuoteOptions = {
  minSize: number
  maxSize: number
  roundTo: number
}

export type QuoteErrorCode = "BAD_SIZE" | "BAD_QUANTITY" | "NO_TIER"

export type QuoteResult =
  | {
      ok: true
      area: number
      unit_price: number
      total: number
    }
  | { ok: false; code: QuoteErrorCode; area?: number }

/** Area in square inches (bounding box). Rounded to avoid float noise. */
export function computeArea(widthIn: number, heightIn: number): number {
  return Math.round(widthIn * heightIn * 10000) / 10000
}

/**
 * Tiered, area-based price. Tier = the one whose [min_area, max_area) contains
 * the area. Line total = tier price x quantity, rounded to `roundTo`.
 * Never guesses a price: no matching tier returns NO_TIER.
 */
export function quoteSticker(
  tiers: PricingTierInput[],
  widthIn: number,
  heightIn: number,
  quantity: number,
  options: QuoteOptions
): QuoteResult {
  const sizeOk = [widthIn, heightIn].every(
    (v) => Number.isFinite(v) && v >= options.minSize && v <= options.maxSize
  )

  if (!sizeOk) {
    return { ok: false, code: "BAD_SIZE" }
  }

  if (!Number.isInteger(quantity) || quantity < 1) {
    return { ok: false, code: "BAD_QUANTITY" }
  }

  const area = computeArea(widthIn, heightIn)
  const tier = tiers.find((t) => area >= t.min_area && area < t.max_area)

  if (!tier) {
    return { ok: false, code: "NO_TIER", area }
  }

  const raw = tier.price * quantity
  const total = options.roundTo > 0 ? Math.round(raw / options.roundTo) * options.roundTo : raw

  return { ok: true, area, unit_price: total / quantity, total }
}

/** Returns an error code when tiers are invalid or overlap, otherwise null. */
export function validateTiers(
  tiers: PricingTierInput[]
): "INVALID_RANGE" | "OVERLAP" | null {
  const sorted = [...tiers].sort((a, b) => a.min_area - b.min_area)

  for (let i = 0; i < sorted.length; i++) {
    const t = sorted[i]

    if (!(t.min_area >= 0 && t.max_area > t.min_area && t.price >= 0)) {
      return "INVALID_RANGE"
    }

    if (i > 0 && t.min_area < sorted[i - 1].max_area) {
      return "OVERLAP"
    }
  }

  return null
}
