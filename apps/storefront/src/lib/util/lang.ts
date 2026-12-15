// The URL prefix is a language ("/bn", "/en"). The store sells in one region
// (Bangladesh, BDT), so the region's country code is a constant, not a URL part.
export const LANGS = ["bn", "en"] as const
export type Lang = (typeof LANGS)[number]

export const DEFAULT_COUNTRY_CODE = (
  process.env.NEXT_PUBLIC_DEFAULT_REGION || "bd"
).toLowerCase()

// The store always prices in the same currency, whatever region the data
// resolves to. It is the Bangladesh taka (BDT).
export const STORE_CURRENCY_CODE = "bdt"

// Machine-facing APIs (UCP, agents) link to the English pages.
export const UCP_LANG: Lang = "en"

export const isLang = (value: string | null | undefined): value is Lang =>
  !!value && (LANGS as readonly string[]).includes(value)

/** "bn", "bn-BD" and similar become "bn"; anything else becomes "en". */
export const toLang = (code: string | null | undefined): Lang =>
  code?.toLowerCase().startsWith("bn") ? "bn" : "en"

/**
 * Language for a URL without one: the saved cookie first, then the visitor's
 * country (Bangladesh gets Bangla), then English. A saved choice is never
 * overridden by location.
 */
export function resolveLang(headers: {
  get(name: string): string | null
}): Lang {
  const saved = /(?:^|;\s*)_medusa_locale=([^;]+)/.exec(
    headers.get("cookie") ?? ""
  )?.[1]

  if (saved) {
    return toLang(decodeURIComponent(saved))
  }

  const country = (
    headers.get("x-vercel-ip-country") ??
    headers.get("cf-ipcountry") ??
    ""
  ).toUpperCase()

  return country === "BD" ? "bn" : "en"
}
