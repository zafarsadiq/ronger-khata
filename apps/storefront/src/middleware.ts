import { NextRequest, NextResponse } from "next/server"
import { isLang, resolveLang } from "@lib/util/lang"

/**
 * The first path segment is the language ("bn" or "en"). A URL without one is
 * redirected to the visitor's language: saved cookie, then country, then English.
 * The language in the URL is passed to server code in `x-rk-lang`.
 */
export function middleware(request: NextRequest) {
  const { pathname, search, origin } = request.nextUrl

  // A file name only, like /robots.txt. A "." in an earlier segment is a page.
  if (/\.[a-z0-9]+$/i.test(pathname)) {
    return NextResponse.next()
  }

  const cacheIdCookie = request.cookies.get("_medusa_cache_id")
  const withCacheId = (response: NextResponse) => {
    if (!cacheIdCookie) {
      response.cookies.set("_medusa_cache_id", crypto.randomUUID(), {
        maxAge: 60 * 60 * 24,
      })
    }

    return response
  }

  const segment = pathname.split("/")[1]?.toLowerCase()

  if (isLang(segment)) {
    const headers = new Headers(request.headers)
    headers.set("x-rk-lang", segment)

    return withCacheId(NextResponse.next({ request: { headers } }))
  }

  const lang = resolveLang(request.headers)
  const rest = pathname === "/" ? "" : pathname

  return withCacheId(
    NextResponse.redirect(`${origin}/${lang}${rest}${search}`, 307)
  )
}

export const config = {
  matcher: [
    "/((?!api/|auth/|ucp/|buy/|\\.well-known/|_next/static|_next/image|favicon.ico|images/|assets/|.*\\.(?:png|svg|jpg|jpeg|gif|webp)$).*)",
  ],
}
