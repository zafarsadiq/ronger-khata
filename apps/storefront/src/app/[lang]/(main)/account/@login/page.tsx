import { Metadata } from "next"

import { getDictionary } from "@lib/i18n"
import { socialProviders } from "@lib/util/social-providers"
import LoginTemplate from "@modules/account/templates/login-template"

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to your Medusa Store account.",
}

export default async function Login() {
  const { dict } = await getDictionary()
  const providers = socialProviders()

  return <LoginTemplate dict={dict} providers={providers} />
}
