export type DiscountTier = {
  min_qty: number
  // null = no upper limit (the last tier, "above N")
  max_qty: number | null
  discount_pct: number
}

export type PricingInput = { rate_per_sq_in: number; tiers: DiscountTier[] }

export type PricingRuleLike = {
  category_id: string | null
  rate_per_sq_in: number | null
  tiers: DiscountTier[] | null
}

export type QuoteOptions = { minSize: number; maxSize: number; roundTo: number }
export type QuoteErrorCode = "BAD_SIZE" | "BAD_QUANTITY" | "NO_RATE"

export type QuoteResult =
  | {
      ok: true
      area: number
      rate_per_sq_in: number
      discount_pct: number
      surcharge_pct: number
      subtotal: number
      unit_price: number
      total: number
    }
  | { ok: false; code: QuoteErrorCode }

/** Area in square inches (bounding box), rounded to avoid float noise. */
export function computeArea(widthIn: number, heightIn: number): number {
  return Math.round(widthIn * heightIn * 10000) / 10000
}

/**
 * Category rules override the global rule field by field: a category's rate and
 * tiers are used when set, otherwise the global ones. Returns null when no rate
 * exists anywhere (pricing is not set up).
 */
export function resolvePricing(
  globalRule: PricingRuleLike | null,
  categoryRules: PricingRuleLike[]
): PricingInput | null {
  const rate =
    categoryRules.find((r) => r.rate_per_sq_in != null)?.rate_per_sq_in ??
    globalRule?.rate_per_sq_in ??
    null
  const tiers =
    categoryRules.find((r) => r.tiers != null)?.tiers ?? globalRule?.tiers ?? []

  return rate == null ? null : { rate_per_sq_in: rate, tiers }
}

export function discountFor(tiers: DiscountTier[], quantity: number): number {
  const tier = tiers.find(
    (t) => quantity >= t.min_qty && (t.max_qty === null || quantity <= t.max_qty)
  )

  return tier?.discount_pct ?? 0
}

/**
 * total = area x rate x quantity, plus option surcharges (such as split backing),
 * less the discount of the quantity tier. Higher quantity tiers carry higher
 * discounts. Rounded to `roundTo`.
 */
export function quoteSticker(
  pricing: PricingInput | null,
  widthIn: number,
  heightIn: number,
  quantity: number,
  options: QuoteOptions,
  surchargePct = 0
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

  if (!pricing || !(pricing.rate_per_sq_in > 0)) {
    return { ok: false, code: "NO_RATE" }
  }

  const area = computeArea(widthIn, heightIn)
  const discount = discountFor(pricing.tiers, quantity)
  const subtotal = area * pricing.rate_per_sq_in * quantity
  const raw = subtotal * (1 + surchargePct / 100) * (1 - discount / 100)
  const total =
    options.roundTo > 0 ? Math.round(raw / options.roundTo) * options.roundTo : raw

  return {
    ok: true,
    area,
    rate_per_sq_in: pricing.rate_per_sq_in,
    discount_pct: discount,
    surcharge_pct: surchargePct,
    subtotal: Math.round(subtotal * 100) / 100,
    unit_price: total / quantity,
    total,
  }
}

/**
 * Tiers must start at 1, be contiguous (next min = previous max + 1), have
 * discounts between 0 and 100, and end with an open-ended tier.
 */
export function validateDiscountTiers(
  tiers: DiscountTier[]
): "INVALID_RANGE" | "OVERLAP" | "GAP" | null {
  if (!tiers.length) {
    return "INVALID_RANGE"
  }

  const s = [...tiers].sort((a, b) => a.min_qty - b.min_qty)

  for (let i = 0; i < s.length; i++) {
    const t = s[i]
    const last = i === s.length - 1

    if (
      !Number.isInteger(t.min_qty) ||
      t.min_qty < 1 ||
      !(t.discount_pct >= 0 && t.discount_pct <= 100) ||
      (t.max_qty === null) !== last ||
      (t.max_qty !== null && t.max_qty < t.min_qty)
    ) {
      return "INVALID_RANGE"
    }

    if (i === 0 && t.min_qty !== 1) {
      return "GAP"
    }

    if (i > 0) {
      const prevMax = s[i - 1].max_qty as number

      if (t.min_qty <= prevMax) {
        return "OVERLAP"
      }

      if (t.min_qty !== prevMax + 1) {
        return "GAP"
      }
    }
  }

  return null
}

export type QuantityPrice = {
  quantity: number
  total: number
  unit_price: number
  discount_pct: number
}

/**
 * Prices a list of preset quantities for the same size and options, for the
 * quantity picker (total and per-sticker price per row).
 */
export function quoteQuantities(
  pricing: PricingInput | null,
  widthIn: number,
  heightIn: number,
  quantities: number[],
  options: QuoteOptions,
  surchargePct = 0
): { ok: true; rows: QuantityPrice[] } | { ok: false; code: QuoteErrorCode } {
  const rows: QuantityPrice[] = []

  for (const quantity of quantities) {
    const q = quoteSticker(pricing, widthIn, heightIn, quantity, options, surchargePct)

    if (!q.ok) {
      return { ok: false, code: q.code }
    }

    rows.push({
      quantity,
      total: q.total,
      unit_price: q.unit_price,
      discount_pct: q.discount_pct,
    })
  }

  return { ok: true, rows }
}
