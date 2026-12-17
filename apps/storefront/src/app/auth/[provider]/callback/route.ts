import { completeSocialLogin, SocialLoginResult } from "@lib/data/social-login"
import { socialProviders } from "@lib/util/social-providers"
import { NextRequest, NextResponse } from "next/server"

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ provider: string }> }
) {
  const { provider } = await params

  if (!socialProviders().some((p) => p === provider)) {
    return new NextResponse("Not found", { status: 404 })
  }

  const query = Object.fromEntries(request.nextUrl.searchParams)
  const expected = request.cookies.get("_rk_oauth_state")?.value
  const result: SocialLoginResult =
    expected && query.state === expected
      ? await completeSocialLogin(provider, query)
      : "failed"

  // `result` is one of a fixed set of words, so it is safe to inline. The
  // channel reaches the configurator tab even if the provider drops `opener`.
  const response = new NextResponse(
    `<!doctype html><meta charset="utf-8"><title>Sign in</title><p>You can close this window.</p>
<script>new BroadcastChannel("rk-auth").postMessage("${result}");window.close()</script>`,
    { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } }
  )
  response.cookies.set("_rk_oauth_state", "", { maxAge: 0, path: "/auth" })

  return response
}
