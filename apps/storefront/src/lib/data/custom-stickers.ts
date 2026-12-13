"use server"

import { sdk } from "@lib/config"
import { revalidateTag } from "next/cache"
import { getAuthHeaders, getCacheTag } from "./cookies"
import { getOrSetCart } from "./cart"

export type Quote =
  | { ok: true; code?: undefined; area: number; unit_price: number; total: number }
  | { ok: false; code: string }

const codeOf = (e: unknown) => (e as Error)?.message ?? "GENERIC"

export async function quoteSticker(input: {
  product_type: string
  width_in: number
  height_in: number
  quantity: number
}): Promise<Quote> {
  return sdk.client
    .fetch<{ quote: { area: number; unit_price: number; total: number } }>(
      "/store/custom-stickers/quote",
      { method: "POST", body: input }
    )
    .then(({ quote }) => ({ ok: true as const, ...quote }))
    .catch((e) => ({ ok: false as const, code: codeOf(e) }))
}

export async function getArtworkUploadUrl(input: {
  filename: string
  mime_type: string
  size: number
}): Promise<{ ok: true; url: string; key: string } | { ok: false; code: string }> {
  const headers = await getAuthHeaders()

  if (!("authorization" in headers)) {
    return { ok: false, code: "LOGIN_REQUIRED" }
  }

  return sdk.client
    .fetch<{ upload: { url: string; key: string } }>(
      "/store/custom-stickers/upload-url",
      { method: "POST", body: input, headers }
    )
    .then(({ upload }) => ({ ok: true as const, ...upload }))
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
