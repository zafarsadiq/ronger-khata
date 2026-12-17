import { sdk } from "@lib/config"
import { socialProviders } from "@lib/util/social-providers"
import { NextRequest, NextResponse } from "next/server"

// Opened in a popup by the login modal. Sends the visitor to the provider.
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ provider: string }> }
) {
  const { provider } = await params

  if (!socialProviders().some((p) => p === provider)) {
    return new NextResponse("Not found", { status: 404 })
  }

  const result = await sdk.auth.login("customer", provider, {})

  if (typeof result !== "object" || !("location" in result) || !result.location) {
    return new NextResponse("Sign-in is not available", { status: 502 })
  }

  const response = NextResponse.redirect(result.location)
  // Ties the callback to this browser, against login CSRF.
  response.cookies.set("_rk_oauth_state", new URL(result.location).searchParams.get("state") ?? "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 600,
    path: "/auth",
  })

  return response
}
