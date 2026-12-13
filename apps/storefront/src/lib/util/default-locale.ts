import "server-only"
import { headers } from "next/headers"

/**
 * First-visit language when no saved preference exists: Bangla for visitors in
 * Bangladesh, English elsewhere. Used only as a fallback; a saved locale cookie
 * always wins and is never overridden by location.
 */
export async function getDefaultLocale(): Promise<string> {
  try {
    const h = await headers()
    const country = (
      h.get("x-vercel-ip-country") ??
      h.get("cf-ipcountry") ??
      ""
    ).toUpperCase()

    return country === "BD" ? "bn" : "en"
  } catch {
    return "en"
  }
}
