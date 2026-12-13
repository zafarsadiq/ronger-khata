import {
  computeArea,
  discountFor,
  quoteSticker,
  resolvePricing,
  validateDiscountTiers,
} from "../pricing"

const tiers = [
  { min_qty: 1, max_qty: 100, discount_pct: 0 },
  { min_qty: 101, max_qty: 300, discount_pct: 10 },
  { min_qty: 301, max_qty: 500, discount_pct: 20 },
  { min_qty: 501, max_qty: null, discount_pct: 30 },
]
const pricing = { rate_per_sq_in: 2.5, tiers }
const opts = { minSize: 1, maxSize: 12, roundTo: 1 }

describe("computeArea", () => {
  it("multiplies width by height", () => {
    expect(computeArea(3, 2.5)).toBe(7.5)
  })
})

describe("discountFor", () => {
  it.each([
    [1, 0],
    [100, 0],
    [101, 10],
    [300, 10],
    [301, 20],
    [500, 20],
    [501, 30],
    [5000, 30],
  ])("quantity %i gets %i%%", (q, pct) => {
    expect(discountFor(tiers, q)).toBe(pct)
  })
})

describe("quoteSticker", () => {
  it("prices by area and rate with no discount at 100 pcs", () => {
    expect(quoteSticker(pricing, 3, 3, 100, opts)).toMatchObject({
      ok: true,
      area: 9,
      discount_pct: 0,
      subtotal: 2250,
      total: 2250,
    })
  })

  it("applies the 10% tier from 101 pcs", () => {
    expect(quoteSticker(pricing, 3, 3, 101, opts)).toMatchObject({
      ok: true,
      discount_pct: 10,
      total: Math.round(9 * 2.5 * 101 * 0.9),
    })
  })

  it("applies the 30% tier above 500 pcs", () => {
    expect(quoteSticker(pricing, 2, 2, 600, opts)).toMatchObject({
      ok: true,
      discount_pct: 30,
      total: 4 * 2.5 * 600 * 0.7,
    })
  })

  it("returns NO_RATE when pricing is not configured", () => {
    expect(quoteSticker(null, 3, 3, 10, opts)).toMatchObject({
      ok: false,
      code: "NO_RATE",
    })
  })

  it("rejects sizes outside the allowed range", () => {
    expect(quoteSticker(pricing, 0.5, 2, 1, opts)).toMatchObject({
      ok: false,
      code: "BAD_SIZE",
    })
  })

  it("rejects invalid quantities", () => {
    expect(quoteSticker(pricing, 2, 2, 0, opts)).toMatchObject({
      ok: false,
      code: "BAD_QUANTITY",
    })
  })

  it("rounds the line total to the configured step", () => {
    const r = quoteSticker(pricing, 1, 3, 3, { ...opts, roundTo: 10 })
    expect(r).toMatchObject({ ok: true, total: 20 })
  })
})

describe("resolvePricing", () => {
  const globalRule = { category_id: null, rate_per_sq_in: 2.5, tiers }

  it("uses the global rule when there is no override", () => {
    expect(resolvePricing(globalRule, [])).toEqual(pricing)
  })

  it("lets a category override only the rate", () => {
    const o = { category_id: "c1", rate_per_sq_in: 4, tiers: null }
    expect(resolvePricing(globalRule, [o])).toEqual({ rate_per_sq_in: 4, tiers })
  })

  it("lets a category override only the tiers", () => {
    const t = [{ min_qty: 1, max_qty: null, discount_pct: 5 }]
    const o = { category_id: "c1", rate_per_sq_in: null, tiers: t }
    expect(resolvePricing(globalRule, [o])).toEqual({ rate_per_sq_in: 2.5, tiers: t })
  })

  it("returns null when no rate exists anywhere", () => {
    expect(resolvePricing(null, [])).toBeNull()
  })
})

describe("validateDiscountTiers", () => {
  it("accepts the example tiers", () => {
    expect(validateDiscountTiers(tiers)).toBeNull()
  })

  it("detects overlap", () => {
    const bad = [
      { min_qty: 1, max_qty: 100, discount_pct: 0 },
      { min_qty: 50, max_qty: null, discount_pct: 10 },
    ]
    expect(validateDiscountTiers(bad)).toBe("OVERLAP")
  })

  it("detects a gap", () => {
    const bad = [
      { min_qty: 1, max_qty: 100, discount_pct: 0 },
      { min_qty: 200, max_qty: null, discount_pct: 10 },
    ]
    expect(validateDiscountTiers(bad)).toBe("GAP")
  })

  it("requires an open-ended last tier and valid percentages", () => {
    expect(
      validateDiscountTiers([{ min_qty: 1, max_qty: 10, discount_pct: 0 }])
    ).toBe("INVALID_RANGE")
    expect(
      validateDiscountTiers([{ min_qty: 1, max_qty: null, discount_pct: 120 }])
    ).toBe("INVALID_RANGE")
  })
})
