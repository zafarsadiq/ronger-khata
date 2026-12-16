import { getLocale } from "@lib/data/locale-actions"
import { bn } from "./bn"
import { en, Dictionary } from "./en"

export type AppLocale = "bn" | "en"
export type { Dictionary }

// Medusa locale codes can be regional ("bn-BD"); the UI dictionaries are by language.
export function toAppLocale(code: string | null | undefined): AppLocale {
  return code?.toLowerCase().startsWith("bn") ? "bn" : "en"
}

export async function getAppLocale(): Promise<AppLocale> {
  return toAppLocale(await getLocale())
}

export async function getDictionary(): Promise<{
  locale: AppLocale
  dict: Dictionary
}> {
  const locale = await getAppLocale()

  return { locale, dict: locale === "bn" ? bn : en }
}

export function format(
  text: string,
  values: Record<string, string | number>
): string {
  return text.replace(/\{(\w+)\}/g, (_, k) => String(values[k] ?? ""))
}

/** Numbers always use Latin digits; -u-nu-latn keeps Bangla currency and grouping. */
export function formatNumber(locale: AppLocale, n: number): string {
  return new Intl.NumberFormat(locale === "bn" ? "bn-BD-u-nu-latn" : "en-US", {
    maximumFractionDigits: 2,
  }).format(n)
}

export function intlLocale(locale: AppLocale): string {
  return locale === "bn" ? "bn-BD-u-nu-latn" : "en-US"
}

export function errorText(dict: Dictionary, code: string | undefined): string {
  const key = `error.${code}` as keyof Dictionary

  return dict[key] ?? dict["error.GENERIC"]
}
