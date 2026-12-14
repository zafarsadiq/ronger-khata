import { ExecArgs } from "@medusajs/framework/types"
import {
  ContainerRegistrationKeys,
} from "@medusajs/framework/utils"
import { createProductCategoriesWorkflow } from "@medusajs/medusa/core-flows"
import { replaceStickerOptionsWorkflow } from "../workflows/replace-sticker-options"
import { upsertPricingRuleWorkflow } from "../workflows/upsert-pricing-rule"

// Sticker types are categories; shape, cut, finish and backing are options.
// Run: npm exec medusa exec ./src/scripts/seed-sticker-pricing.ts
// Rates and surcharges below are EXAMPLES. Replace them via the admin API:
// PUT /admin/sticker-pricing and PUT /admin/sticker-options.
const CATEGORIES = [
  { name: "Printed vinyl", handle: "printed-vinyl" },
  { name: "Holographic", handle: "holographic" },
  { name: "Glitter", handle: "glitter" },
  { name: "Clear", handle: "clear" },
  { name: "Sticker sheets", handle: "sticker-sheets" },
  { name: "Bumper stickers", handle: "bumper" },
  { name: "Magnets", handle: "magnets" },
]

const opt = (code: string, en: string, bn: string, surcharge_pct = 0, is_default = false) => ({
  code,
  label_en: en,
  label_bn: bn,
  surcharge_pct,
  is_default,
})

const GLOBAL_OPTIONS = {
  shape: [
    opt("custom", "Custom shape", "নিজস্ব শেপ", 0, true),
    opt("circle", "Circle", "গোল"),
    opt("square", "Square", "বর্গাকার"),
    opt("rectangle", "Rectangle", "আয়তাকার"),
    opt("oval", "Oval", "ডিম্বাকার"),
    opt("rounded-corner", "Rounded corners", "গোল কোণা"),
  ],
  cut: [
    opt("die-cut", "Die-cut", "ডাই-কাট", 0, true),
    opt("kiss-cut", "Kiss-cut", "কিস-কাট"),
  ],
  finish: [opt("matte", "Matte", "ম্যাট", 0, true), opt("gloss", "Gloss", "গ্লস")],
  backing: [
    opt("standard", "Standard backing", "সাধারণ ব্যাকিং", 0, true),
    opt("split", "Split-back (easy peel)", "স্প্লিট-ব্যাক (সহজে খোলা)", 10),
  ],
} as const

export default async function seedStickerPricing({ container }: ExecArgs) {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)

  await upsertPricingRuleWorkflow(container).run({
    input: {
      category_id: null,
      rate_per_sq_in: 2.5,
      tiers: [
        { min_qty: 1, max_qty: 100, discount_pct: 0 },
        { min_qty: 101, max_qty: 300, discount_pct: 10 },
        { min_qty: 301, max_qty: 500, discount_pct: 20 },
        { min_qty: 501, max_qty: null, discount_pct: 30 },
      ],
    },
  })

  for (const [kind, options] of Object.entries(GLOBAL_OPTIONS)) {
    await replaceStickerOptionsWorkflow(container).run({
      input: {
        category_id: null,
        kind: kind as keyof typeof GLOBAL_OPTIONS,
        options: [...options],
      },
    })
  }

  const { data: existing } = await query.graph({
    entity: "product_category",
    fields: ["id", "handle"],
    filters: { handle: CATEGORIES.map((c) => c.handle) },
  })
  const have = new Set(existing.map((c) => c.handle))
  const missing = CATEGORIES.filter((c) => !have.has(c.handle))

  if (missing.length) {
    await createProductCategoriesWorkflow(container).run({
      input: {
        product_categories: missing.map((c) => ({ ...c, is_active: true })),
      },
    })
  }

  const { data: cats } = await query.graph({
    entity: "product_category",
    fields: ["id", "handle"],
    filters: { handle: CATEGORIES.map((c) => c.handle) },
  })
  const id = (handle: string) => cats.find((c) => c.handle === handle)!.id

  // Category overrides: holographic and glitter vinyl are gloss only; clear
  // stickers have no split-back.
  const overrides: [string, "finish" | "backing", ReturnType<typeof opt>[]][] = [
    ["holographic", "finish", [opt("gloss", "Gloss", "গ্লস", 0, true)]],
    ["glitter", "finish", [opt("gloss", "Gloss", "গ্লস", 0, true)]],
    ["clear", "backing", [opt("standard", "Standard backing", "সাধারণ ব্যাকিং", 0, true)]],
  ]

  for (const [handle, kind, options] of overrides) {
    await replaceStickerOptionsWorkflow(container).run({
      input: { category_id: id(handle), kind, options },
    })
  }
}
