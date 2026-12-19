"use client"

import { login } from "@lib/data/customer"
import type { Dictionary } from "@lib/i18n"
import type { SocialProvider } from "@lib/util/social-providers"
import { LOGIN_VIEW } from "@modules/account/templates/login-template"
import ErrorMessage from "@modules/checkout/components/error-message"
import { SubmitButton } from "@modules/checkout/components/submit-button"
import Input from "@modules/common/components/input"
import SocialLoginButtons from "@modules/common/components/social-login-buttons"
import { useRouter } from "next/navigation"
import { useActionState, useEffect, useState } from "react"

type Props = {
  setCurrentView: (view: LOGIN_VIEW) => void
  dict: Dictionary
  providers: SocialProvider[]
}

const Login = ({ setCurrentView, dict, providers }: Props) => {
  const [message, formAction] = useActionState(login, null)
  const router = useRouter()
  const [socialError, setSocialError] = useState("")

  useEffect(() => {
    const channel = new BroadcastChannel("rk-auth")

    channel.onmessage = ({ data }) => {
      if (data === "success") {
        router.refresh()
      } else {
        setSocialError(
          dict[`auth.${data}` as keyof Dictionary] ?? dict["auth.failed"]
        )
      }
    }

    return () => channel.close()
  }, [dict, router])

  const formError = message?.state === "error" ? message.error : null

  return (
    <div
      className="max-w-sm w-full flex flex-col items-center"
      data-testid="login-page"
    >
      <h1 className="text-large-semi uppercase mb-6">Welcome back</h1>
      <p className="text-center text-base-regular text-ui-fg-base mb-8">
        Sign in to access an enhanced shopping experience.
      </p>
      {message?.state === "verification_required" && (
        <div
          className="w-full mb-6 text-center text-base-regular text-ui-fg-base bg-ui-bg-subtle border border-ui-border-base rounded-rounded p-4"
          data-testid="login-verification-message"
        >
          We sent a verification link to <strong>{message.email}</strong>.
          Please verify your email, then sign in.
        </div>
      )}
      {providers.length > 0 && (
        <div className="w-full">
          <div className="flex flex-col gap-2">
            <SocialLoginButtons
              providers={providers}
              dict={dict}
              onError={setSocialError}
            />
          </div>
          <p className="my-4 text-center text-small-regular text-ui-fg-base">
            {dict["auth.or"]}
          </p>
        </div>
      )}
      <form
        className="w-full"
        action={formAction}
        onSubmit={() => setSocialError("")}
      >
        <div className="flex flex-col w-full gap-y-2">
          <Input
            label="Email"
            name="email"
            type="email"
            title="Enter a valid email address."
            autoComplete="email"
            required
            data-testid="email-input"
          />
          <Input
            label="Password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            data-testid="password-input"
          />
        </div>
        <ErrorMessage
          error={socialError || formError}
          data-testid="login-error-message"
        />
        <SubmitButton data-testid="sign-in-button" className="w-full mt-6">
          Sign in
        </SubmitButton>
      </form>
      <span className="text-center text-ui-fg-base text-small-regular mt-6">
        Not a member?{" "}
        <button
          onClick={() => setCurrentView(LOGIN_VIEW.REGISTER)}
          className="underline"
          data-testid="register-button"
        >
          Join us
        </button>
        .
      </span>
    </div>
  )
}

export default Login
