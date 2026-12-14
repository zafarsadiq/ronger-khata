/**
 * Seeds the sticker store: Bangladesh region and BDT, categories, tags, custom
 * and ready-made products, global pricing, and the sticker attributes (shape,
 * cut style, finish, backing).
 *
 *   npm exec medusa exec ./src/scripts/seed-sticker-catalog.ts
 *
 * Run it after `medusa db:migrate` (the initial data seed must already have run).
 * Re-running is safe: anything that already exists (matched by handle, tag value,
 * region country, or rule) is skipped or replaced with the same values.
 *
 * Rates, prices, surcharges and names below are EXAMPLES. Change them in the
 * Admin or through PUT /admin/sticker-pricing and PUT /admin/sticker-options.
 */
import type { ExecArgs } from "@medusajs/framework/types"
import {
  ContainerRegistrationKeys,
  MedusaError,
  ProductStatus,
} from "@medusajs/framework/utils"
import {
  createProductCategoriesWorkflow,
  createProductsWorkflow,
  createProductTagsWorkflow,
  createRegionsWorkflow,
  createTaxRegionsWorkflow,
  updateStoresWorkflow,
} from "@medusajs/medusa/core-flows"
import { DEFAULT_REGION_STORE_POLICIES } from "../lib/region-store-policies"
import { replaceStickerOptionsWorkflow } from "../workflows/replace-sticker-options"
import { upsertPricingRuleWorkflow } from "../workflows/upsert-pricing-rule"

const COUNTRY = "bd"
const CURRENCY = "bdt"

// ---- Categories -------------------------------------------------------------

// Sticker TYPES. Each has one custom product and can override pricing/options.
const CUSTOM_TYPES = [
  { name: "Printed vinyl", handle: "printed-vinyl", blurb: "Full-colour waterproof vinyl, cut to your design." },
  { name: "Holographic", handle: "holographic", blurb: "Rainbow-shine vinyl that shifts in the light." },
  { name: "Glitter", handle: "glitter", blurb: "A sparkling vinyl finish for your artwork." },
  { name: "Clear", handle: "clear", blurb: "See-through background, only your print shows." },
  { name: "Sticker sheets", handle: "sticker-sheets", blurb: "Several designs together on one sheet." },
  { name: "Bumper stickers", handle: "bumper", blurb: "Larger stickers made for bumpers." },
  { name: "Magnets", handle: "magnets", blurb: "Your artwork on a flexible magnet." },
]

const READY_MADE = { name: "Ready-made stickers", handle: "ready-made" }
const READY_MADE_CHILDREN = [
  { name: "Animals", handle: "animals" },
  { name: "Nature", handle: "nature" },
  { name: "Space", handle: "space" },
  { name: "Food and drink", handle: "food-and-drink" },
  { name: "Fun", handle: "fun" },
]

// ---- Ready-made products (from the design prototype) -------------------------

const TAGS = ["cute", "animal", "nature", "plant", "space", "fun", "food"]
const SIZES = [
  { label: "2 inch", extra: 0 },
  { label: "3 inch", extra: 10 },
  { label: "4 inch", extra: 25 },
]

const READY_PRODUCTS = [
  { title: "Cat sticker", handle: "cat-sticker", category: "animals", tags: ["cute", "animal"], price: 40 },
  { title: "Leaf sticker", handle: "leaf-sticker", category: "nature", tags: ["nature", "plant"], price: 35 },
  { title: "Rocket sticker", handle: "rocket-sticker", category: "space", tags: ["space", "fun"], price: 45 },
  { title: "Coffee sticker", handle: "coffee-sticker", category: "food-and-drink", tags: ["food", "cute"], price: 40 },
  { title: "Moon sticker", handle: "moon-sticker", category: "space", tags: ["space", "nature"], price: 35 },
  { title: "Music sticker", handle: "music-sticker", category: "fun", tags: ["fun"], price: 50 },
  { title: "Hilsa sticker", handle: "hilsa-sticker", category: "food-and-drink", tags: ["food", "animal"], price: 45 },
  { title: "Flower sticker", handle: "flower-sticker", category: "nature", tags: ["nature", "cute"], price: 35 },
]

// ---- Sticker attributes (shape, cut style, finish, backing) ------------------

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

// Holographic and glitter vinyl are gloss only; clear stickers have no split-back.
const OPTION_OVERRIDES: [string, "finish" | "backing", ReturnType<typeof opt>[]][] = [
  ["holographic", "finish", [opt("gloss", "Gloss", "গ্লস", 0, true)]],
  ["glitter", "finish", [opt("gloss", "Gloss", "গ্লস", 0, true)]],
  ["clear", "backing", [opt("standard", "Standard backing", "সাধারণ ব্যাকিং", 0, true)]],
]

export default async function seedStickerCatalog({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)

  // ---- Prerequisites from the initial data seed --------------------------------
  const { data: channels } = await query.graph({
    entity: "sales_channel",
    fields: ["id", "name"],
  })
  const { data: profiles } = await query.graph({
    entity: "shipping_profile",
    fields: ["id"],
  })
  const { data: stores } = await query.graph({
    entity: "store",
    fields: ["id", "supported_currencies.currency_code", "supported_currencies.is_default"],
  })
  const channel = channels[0]
  const profile = profiles[0]
  const store = stores[0]

  if (!channel || !profile || !store) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      "No store, sales channel or shipping profile found. Run the initial data seed first."
    )
  }

  // ---- BDT and the Bangladesh region -------------------------------------------
  const currencies = (store.supported_currencies ?? []).filter(Boolean) as {
    currency_code: string
  }[]

  if (!currencies.some((c) => c.currency_code === CURRENCY)) {
    await updateStoresWorkflow(container).run({
      input: {
        selector: { id: store.id },
        update: {
          supported_currencies: [
            { currency_code: CURRENCY, is_default: true },
            ...currencies.map((c) => ({ currency_code: c.currency_code, is_default: false })),
          ],
        },
      },
    })
    logger.info("Added BDT as the default store currency.")
  }

  const { data: regions } = await query.graph({
    entity: "region",
    fields: ["id", "countries.iso_2"],
  })

  const hasRegion = (regions as { countries?: ({ iso_2?: string } | null)[] }[]).some(
    (r) => r.countries?.some((c) => c?.iso_2 === COUNTRY)
  )

  if (!hasRegion) {
    await createRegionsWorkflow(container).run({
      input: {
        regions: [
          {
            name: "Bangladesh",
            currency_code: CURRENCY,
            countries: [COUNTRY],
            payment_providers: ["pp_system_default"],
            metadata: DEFAULT_REGION_STORE_POLICIES,
          },
        ],
      },
    })
    logger.info("Created the Bangladesh region.")
  }

  const { data: taxRegions } = await query.graph({
    entity: "tax_region",
    fields: ["id", "country_code"],
    filters: { country_code: COUNTRY },
  })

  if (!taxRegions.length) {
    await createTaxRegionsWorkflow(container).run({
      input: [{ country_code: COUNTRY, provider_id: "tp_system" }],
    })
  }

  // ---- Categories --------------------------------------------------------------
  const wanted = [
    ...CUSTOM_TYPES.map(({ name, handle }) => ({ name, handle })),
    READY_MADE,
    ...READY_MADE_CHILDREN,
  ]
  const categoryIds = async () => {
    const { data } = await query.graph({
      entity: "product_category",
      fields: ["id", "handle"],
      filters: { handle: wanted.map((c) => c.handle) },
    })

    return new Map(data.map((c) => [c.handle as string, c.id as string]))
  }

  let ids = await categoryIds()
  const parents = [...CUSTOM_TYPES, READY_MADE].filter((c) => !ids.has(c.handle))

  if (parents.length) {
    await createProductCategoriesWorkflow(container).run({
      input: {
        product_categories: parents.map(({ name, handle }) => ({
          name,
          handle,
          is_active: true,
        })),
      },
    })
    ids = await categoryIds()
  }

  const children = READY_MADE_CHILDREN.filter((c) => !ids.has(c.handle))

  if (children.length) {
    await createProductCategoriesWorkflow(container).run({
      input: {
        product_categories: children.map((c) => ({
          ...c,
          is_active: true,
          parent_category_id: ids.get(READY_MADE.handle),
        })),
      },
    })
    ids = await categoryIds()
  }

  // ---- Tags --------------------------------------------------------------------
  const { data: existingTags } = await query.graph({
    entity: "product_tag",
    fields: ["id", "value"],
    filters: { value: TAGS },
  })
  const missingTags = TAGS.filter((t) => !existingTags.some((e) => e.value === t))

  if (missingTags.length) {
    await createProductTagsWorkflow(container).run({
      input: { product_tags: missingTags.map((value) => ({ value })) },
    })
  }

  const { data: tags } = await query.graph({
    entity: "product_tag",
    fields: ["id", "value"],
    filters: { value: TAGS },
  })
  const tagId = (value: string) => tags.find((t) => t.value === value)!.id as string

  // ---- Products ----------------------------------------------------------------
  const handles = [...CUSTOM_TYPES.map((c) => c.handle), ...READY_PRODUCTS.map((p) => p.handle)]
  const { data: existingProducts } = await query.graph({
    entity: "product",
    fields: ["handle"],
    filters: { handle: handles },
  })
  const have = new Set(existingProducts.map((p) => p.handle))

  const common = {
    status: ProductStatus.PUBLISHED,
    shipping_profile_id: profile.id,
    sales_channels: [{ id: channel.id }],
  }

  // One product per custom type. The price below is a placeholder: the real
  // price is computed from area, rate, options and quantity when it is added.
  const customProducts = CUSTOM_TYPES.filter((c) => !have.has(c.handle)).map((c) => ({
    ...common,
    title: c.name,
    handle: c.handle,
    description: c.blurb,
    category_ids: [ids.get(c.handle)!],
    metadata: { custom_sticker: true },
    options: [{ title: "Type", values: ["Custom"] }],
    variants: [
      {
        title: "Custom",
        sku: `CUSTOM-${c.handle.toUpperCase()}`,
        options: { Type: "Custom" },
        manage_inventory: false,
        prices: [{ currency_code: CURRENCY, amount: 1 }],
      },
    ],
  }))

  const readyProducts = READY_PRODUCTS.filter((p) => !have.has(p.handle)).map((p) => ({
    ...common,
    title: p.title,
    handle: p.handle,
    description: `Ready-made ${p.title.toLowerCase()}, printed on waterproof vinyl.`,
    category_ids: [ids.get(p.category)!, ids.get(READY_MADE.handle)!],
    tag_ids: p.tags.map(tagId),
    options: [{ title: "Size", values: SIZES.map((s) => s.label) }],
    variants: SIZES.map((s) => ({
      title: s.label,
      sku: `${p.handle.toUpperCase()}-${s.label.charAt(0)}`,
      options: { Size: s.label },
      manage_inventory: false,
      prices: [{ currency_code: CURRENCY, amount: p.price + s.extra }],
    })),
  }))

  const products = [...customProducts, ...readyProducts]

  if (products.length) {
    await createProductsWorkflow(container).run({ input: { products } })
    logger.info(`Created ${customProducts.length} custom and ${readyProducts.length} ready-made products.`)
  }

  // ---- Pricing and attributes --------------------------------------------------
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

  for (const [handle, kind, options] of OPTION_OVERRIDES) {
    await replaceStickerOptionsWorkflow(container).run({
      input: { category_id: ids.get(handle)!, kind, options },
    })
  }

  logger.info("Sticker catalog seeded.")
}
