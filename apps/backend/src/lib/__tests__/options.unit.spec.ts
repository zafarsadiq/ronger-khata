import { OptionRow, resolveOptions, selectOptions, validateOptionSet } from "../options"
import { quoteSticker } from "../pricing"

const row = (p: Partial<OptionRow> & Pick<OptionRow, "kind" | "code">): OptionRow => ({
  category_id: null,
  label_en: p.code,
  label_bn: p.code,
  surcharge_pct: 0,
  position: 0,
  is_default: false,
  ...p,
})

const rows: OptionRow[] = [
  row({ kind: "shape", code: "custom", is_default: true }),
  row({ kind: "shape", code: "circle", position: 1 }),
  row({ kind: "cut", code: "die-cut", is_default: true }),
  row({ kind: "cut", code: "kiss-cut", position: 1 }),
  row({ kind: "finish", code: "matte", is_default: true }),
  row({ kind: "finish", code: "gloss", position: 1 }),
  row({ kind: "backing", code: "standard", is_default: true }),
  row({ kind: "backing", code: "split", surcharge_pct: 10, position: 1 }),
  row({ kind: "finish", code: "gloss", category_id: "holo", is_default: true }),
  row({ kind: "backing", code: "standard", category_id: "clear", is_default: true }),
]

describe("resolveOptions", () => {
  it("uses global choices by default", () => {
    expect(resolveOptions(rows, ["x"]).finish.map((o) => o.code)).toEqual(["matte", "gloss"])
  })

  it("lets a category replace the choices of one kind only", () => {
    const r = resolveOptions(rows, ["holo"])
    expect(r.finish.map((o) => o.code)).toEqual(["gloss"])
    expect(r.cut.map((o) => o.code)).toEqual(["die-cut", "kiss-cut"])
  })

  it("removes split backing for clear stickers", () => {
    expect(resolveOptions(rows, ["clear"]).backing.map((o) => o.code)).toEqual(["standard"])
  })
})

describe("selectOptions", () => {
  const resolved = resolveOptions(rows, [])

  it("applies defaults when nothing is chosen", () => {
    const r = selectOptions(resolved, {})
    expect(r).toMatchObject({ ok: true, surcharge_pct: 0 })
  })

  it("adds the surcharge of split backing", () => {
    expect(selectOptions(resolved, { backing: "split" })).toMatchObject({
      ok: true,
      surcharge_pct: 10,
    })
  })

  it("refuses a choice the product does not offer", () => {
    expect(selectOptions(resolveOptions(rows, ["clear"]), { backing: "split" })).toEqual({
      ok: false,
      code: "BAD_OPTION",
    })
    expect(selectOptions(resolved, { shape: "hexagon" })).toMatchObject({ ok: false })
  })
})

describe("surcharge in the price", () => {
  const pricing = { rate_per_sq_in: 2.5, tiers: [{ min_qty: 1, max_qty: null, discount_pct: 10 }] }
  const opts = { minSize: 1, maxSize: 12, roundTo: 1 }

  it("applies the surcharge before the discount", () => {
    const r = quoteSticker(pricing, 3, 3, 100, opts, 10)
    expect(r).toMatchObject({ ok: true, surcharge_pct: 10, total: Math.round(2250 * 1.1 * 0.9) })
  })
})

describe("validateOptionSet", () => {
  it("rejects duplicate codes and several defaults", () => {
    expect(validateOptionSet([{ code: "a", surcharge_pct: 0 }, { code: "a", surcharge_pct: 0 }])).toBe("DUPLICATE_CODE")
    expect(
      validateOptionSet([
        { code: "a", surcharge_pct: 0, is_default: true },
        { code: "b", surcharge_pct: 0, is_default: true },
      ])
    ).toBe("MULTIPLE_DEFAULTS")
  })

  it("accepts a valid set", () => {
    expect(validateOptionSet([{ code: "a", surcharge_pct: 10, is_default: true }])).toBeNull()
  })
})
