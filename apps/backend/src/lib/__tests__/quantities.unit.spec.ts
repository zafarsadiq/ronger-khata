import { quoteQuantities } from "../pricing"

const pricing = {
  rate_per_sq_in: 2.5,
  tiers: [
    { min_qty: 1, max_qty: 100, discount_pct: 0 },
    { min_qty: 101, max_qty: 300, discount_pct: 10 },
    { min_qty: 301, max_qty: null, discount_pct: 20 },
  ],
}
const opts = { minSize: 1, maxSize: 12, roundTo: 1 }

describe("quoteQuantities", () => {
  it("returns total, per-sticker price and discount for each quantity", () => {
    const r = quoteQuantities(pricing, 3, 3, [100, 200, 500], opts)

    expect(r).toEqual({
      ok: true,
      rows: [
        { quantity: 100, total: 2250, unit_price: 22.5, discount_pct: 0 },
        { quantity: 200, total: 4050, unit_price: 20.25, discount_pct: 10 },
        { quantity: 500, total: 9000, unit_price: 18, discount_pct: 20 },
      ],
    })
  })

  it("includes option surcharges in every row", () => {
    const r = quoteQuantities(pricing, 3, 3, [100], opts, 10)
    expect(r).toMatchObject({ ok: true, rows: [{ total: 2475 }] })
  })

  it("fails as a whole with the pricing error code", () => {
    expect(quoteQuantities(null, 3, 3, [100], opts)).toEqual({ ok: false, code: "NO_RATE" })
    expect(quoteQuantities(pricing, 20, 3, [100], opts)).toEqual({ ok: false, code: "BAD_SIZE" })
  })
})
