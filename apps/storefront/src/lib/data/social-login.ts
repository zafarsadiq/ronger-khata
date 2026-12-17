import "server-only"

import { sdk } from "@lib/config"
import { revalidateTag } from "next/cache"
import { getCacheTag, setAuthToken } from "./cookies"
import { transferCart } from "./customer"

export type SocialLoginResult = "success" | "failed" | "emailTaken" | "noEmail"

const decode = (token: string) =>
  JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString()) as {
    actor_id?: string
    user_metadata?: { email?: string; given_name?: string; family_name?: string }
  }

export async function completeSocialLogin(
  provider: string,
  query: Record<string, string>
): Promise<SocialLoginResult> {
  try {
    let token = await sdk.auth.callback("customer", provider, query)

    if (typeof token !== "string") {
      return "failed"
    }

    const { actor_id, user_metadata } = decode(token)

    // First sign-in: create the customer, then refresh to get a token bound to it.
    if (!actor_id) {
      if (!user_metadata?.email) {
        return "noEmail"
      }

      const headers = { authorization: `Bearer ${token}` }

      try {
        await sdk.store.customer.create(
          {
            email: user_metadata.email,
            first_name: user_metadata.given_name,
            last_name: user_metadata.family_name,
          },
          {},
          headers
        )
      } catch (error) {
        return /already (has|exists)/i.test(String(error)) ? "emailTaken" : "failed"
      }

      token = (await sdk.auth.refresh(headers)).token
    }

    await setAuthToken(token)
    revalidateTag(await getCacheTag("customers"), { expire: 0 })

    // The visitor is signed in even if moving the cart fails.
    await transferCart().catch(() => null)

    return "success"
  } catch {
    return "failed"
  }
}
