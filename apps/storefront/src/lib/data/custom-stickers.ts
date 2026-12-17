"use server"

import { sdk } from "@lib/config"
import { revalidateTag } from "next/cache"
import { getAuthHeaders, getCacheTag } from "./cookies"
import { getOrSetCart } from "./cart"

export type Quote =
  | {
      ok: true
      code?: undefined
      area: number
      rate_per_sq_in: number
      discount_pct: number
      surcharge_pct: number
      subtotal: number
      unit_price: number
      total: number
    }
  | { ok: false; code: string }

export type QuantityPrice = {
  quantity: number
  total: number
  unit_price: number
  discount_pct: number
}

export type DiscountTier = {
  min_qty: number
  max_qty: number | null
  discount_pct: number
}

export type StickerPricing = {
  rate_per_sq_in: number
  tiers: DiscountTier[]
}

export type OptionKind = "shape" | "cut" | "finish" | "backing"

export type StickerOption = {
  code: string
  label_en: string
  label_bn: string
  surcharge_pct: number
  is_default: boolean
}

export type StickerOptions = Record<OptionKind, StickerOption[]>

export type StickerCatalog = {
  pricing: StickerPricing | null
  options: StickerOptions
}

const codeOf = (e: unknown) => (e as Error)?.message ?? "GENERIC"

export async function quoteSticker(input: {
  variant_id: string
  width_in: number
  height_in: number
  quantity: number
  options: Record<string, string>
}): Promise<Quote> {
  return sdk.client
    .fetch<{ quote: Omit<Extract<Quote, { ok: true }>, "ok" | "code"> }>(
      "/store/custom-stickers/quote",
      { method: "POST", body: input }
    )
    .then(({ quote }) => ({ ok: true as const, ...quote }))
    .catch((e) => ({ ok: false as const, code: codeOf(e) }))
}

/** Total and per-sticker price for every preset quantity. */
export async function getQuantityPrices(input: {
  variant_id: string
  width_in: number
  height_in: number
  options: Record<string, string>
}): Promise<{ ok: true; rows: QuantityPrice[] } | { ok: false; code: string }> {
  return sdk.client
    .fetch<{ rows: QuantityPrice[] }>("/store/custom-stickers/quantity-prices", {
      method: "POST",
      body: input,
    })
    .then(({ rows }) => ({ ok: true as const, rows }))
    .catch((e) => ({ ok: false as const, code: codeOf(e) }))
}

/** Rate, bulk-discount tiers and option choices for one product. */
export async function getPricing(
  variantId: string
): Promise<StickerCatalog | null> {
  return sdk.client
    .fetch<StickerCatalog>("/store/custom-stickers/pricing", {
      method: "GET",
      query: { variant_id: variantId },
    })
    .catch(() => null)
}

export async function uploadArtwork(
  form: FormData
): Promise<{ ok: true; key: string } | { ok: false; code: string }> {
  const headers = await getAuthHeaders()

  if (!("authorization" in headers)) {
    return { ok: false, code: "LOGIN_REQUIRED" }
  }

  const file = form.get("file")

  if (!file || typeof file === "string") {
    return { ok: false, code: "NEED_FILE" }
  }

  const body = new FormData()
  body.append("file", file, file.name)

  return sdk.client
    .fetch<{ upload: { key: string } }>(
      "/store/custom-stickers/artwork",
      { method: "POST", body, headers: { ...headers, "content-type": null } }
    )
    .then(({ upload }) => ({ ok: true as const, key: upload.key }))
    .catch((e) => ({ ok: false as const, code: codeOf(e) }))
}

// Adds the custom item to the cart and creates the proof request ("awaiting
// proof"). The price is computed on the server; none is sent from here.
export async function submitCustomSticker(input: {
  countryCode: string
  variant_id: string
  width_in: number
  height_in: number
  quantity: number
  artwork_key: string
  artwork_filename: string
  options: Record<string, string>
}): Promise<{ ok: true } | { ok: false; code: string }> {
  const headers = await getAuthHeaders()

  if (!("authorization" in headers)) {
    return { ok: false, code: "LOGIN_REQUIRED" }
  }

  const cart = await getOrSetCart(input.countryCode)
  const { countryCode: _country, ...rest } = input

  try {
    await sdk.client.fetch("/store/custom-stickers/cart-items", {
      method: "POST",
      body: { ...rest, cart_id: cart.id },
      headers,
    })
  } catch (e) {
    return { ok: false, code: codeOf(e) }
  }

  const cartTag = await getCacheTag("carts")
  if (cartTag) {
    revalidateTag(cartTag, { expire: 0 })
  }

  return { ok: true }
}

/** True when the cart holds a custom item whose latest proof is not approved. */
export async function isCartBlockedByProofs(cartId: string): Promise<boolean> {
  const headers = await getAuthHeaders()

  if (!("authorization" in headers)) {
    return false
  }

  return sdk.client
    .fetch<{ blocked: boolean }>("/store/custom-stickers/cart-status", {
      method: "GET",
      query: { cart_id: cartId },
      headers,
      cache: "no-store",
    })
    .then(({ blocked }) => blocked)
    .catch(() => false)
}
