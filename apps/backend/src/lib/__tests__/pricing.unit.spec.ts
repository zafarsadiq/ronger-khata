import { computeArea, quoteSticker, validateTiers } from "../pricing"

const tiers = [
  { min_area: 0, max_area: 4, price: 60 },
  { min_area: 4, max_area: 9, price: 120 },
  { min_area: 9, max_area: 25, price: 260 },
]
const opts = { minSize: 1, maxSize: 12, roundTo: 1 }

describe("computeArea", () => {
  it("multiplies width by height", () => {
    expect(computeArea(3, 2.5)).toBe(7.5)
  })
})

describe("quoteSticker", () => {
  it("uses the tier containing the area and multiplies by quantity", () => {
    const r = quoteSticker(tiers, 2, 3, 10, opts)
    expect(r).toMatchObject({ ok: true, area: 6, total: 1200, unit_price: 120 })
  })

  it("treats the max boundary as exclusive", () => {
    const r = quoteSticker(tiers, 3, 3, 1, opts)
    expect(r).toMatchObject({ ok: true, total: 260 })
  })

  it("returns NO_TIER instead of guessing a price", () => {
    expect(quoteSticker(tiers, 6, 6, 1, opts)).toMatchObject({
      ok: false,
      code: "NO_TIER",
    })
  })

  it("rejects sizes outside the allowed range", () => {
    expect(quoteSticker(tiers, 0.5, 2, 1, opts)).toMatchObject({
      ok: false,
      code: "BAD_SIZE",
    })
  })

  it("rejects invalid quantities", () => {
    expect(quoteSticker(tiers, 2, 2, 0, opts)).toMatchObject({
      ok: false,
      code: "BAD_QUANTITY",
    })
  })

  it("applies rounding to the line total", () => {
    const odd = [{ min_area: 0, max_area: 4, price: 33 }]
    const r = quoteSticker(odd, 1, 2, 3, { ...opts, roundTo: 10 })
    expect(r).toMatchObject({ ok: true, total: 100, unit_price: 100 / 3 })
  })
})

describe("validateTiers", () => {
  it("accepts contiguous tiers", () => {
    expect(validateTiers(tiers)).toBeNull()
  })

  it("detects overlap", () => {
    expect(
      validateTiers([...tiers, { min_area: 8, max_area: 12, price: 1 }])
    ).toBe("OVERLAP")
  })

  it("detects invalid ranges", () => {
    expect(validateTiers([{ min_area: 5, max_area: 5, price: 1 }])).toBe(
      "INVALID_RANGE"
    )
  })
})
