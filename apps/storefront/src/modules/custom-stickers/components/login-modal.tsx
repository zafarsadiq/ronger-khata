"use client"

import { login } from "@lib/data/customer"
import type { Dictionary } from "@lib/i18n"
import type { SocialProvider } from "@lib/util/social-providers"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { useEffect, useRef, useState, useTransition } from "react"

type Props = {
  dict: Dictionary
  providers: SocialProvider[]
  onClose: () => void
  onSuccess: () => void
}

export default function LoginModal({ dict, providers, onClose, onSuccess }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [error, setError] = useState("")
  const [pending, startTransition] = useTransition()

  useEffect(() => {
    if (!dialog.current?.open) {
      dialog.current?.showModal()
    }
  }, [])

  useEffect(() => {
    const channel = new BroadcastChannel("rk-auth")
    channel.onmessage = ({ data }) => {
      if (data === "success") {
        onSuccess()
      } else {
        setError(dict[`auth.${data}` as keyof Dictionary] ?? dict["auth.failed"])
      }
    }

    return () => channel.close()
  }, [dict, onSuccess])

  function social(provider: SocialProvider) {
    setError("")

    if (!window.open(`/auth/${provider}`, "rk-login", "width=500,height=650")) {
      setError(dict["auth.blocked"])
    }
  }

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)

    startTransition(async () => {
      setError("")
      const result = await login(null, data)

      if (result?.state === "success") {
        onSuccess()
      } else {
        setError(
          dict[result?.state === "verification_required" ? "auth.verify" : "auth.failed"]
        )
      }
    })
  }

  const input = "w-full rounded-md border border-ui-border-base bg-white px-3 py-2"
  const button = "w-full rounded-rounded px-5 py-3 font-semibold disabled:opacity-50"

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-labelledby="rk-login-title"
      className="m-auto w-[min(92vw,400px)] rounded-large bg-[var(--rk-paper)] p-6 text-[var(--rk-navy)] backdrop:bg-black/60"
    >
      <div className="flex items-start justify-between gap-4">
        <h2 id="rk-login-title" className="text-xl-semi">
          {dict["auth.title"]}
        </h2>
        <button type="button" onClick={onClose} aria-label={dict["auth.close"]} className="px-2 text-2xl leading-none">
          ×
        </button>
      </div>
      <p className="mt-2">{dict["auth.sub"]}</p>

      {providers.length > 0 && (
        <>
          <div className="mt-4 flex flex-col gap-2">
            {providers.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => social(p)}
                className={`${button} ${
                  p === "google"
                    ? "border border-ui-border-base bg-white text-black"
                    : "bg-[#1877f2] text-white"
                }`}
              >
                {dict[`auth.${p}`]}
              </button>
            ))}
          </div>
          <p className="mt-4 text-center text-small-regular">{dict["auth.or"]}</p>
        </>
      )}

      <form onSubmit={submit} className="mt-3 flex flex-col gap-2">
        <input name="email" type="email" required autoComplete="email" aria-label={dict["auth.email"]} placeholder={dict["auth.email"]} className={input} />
        <input name="password" type="password" required autoComplete="current-password" aria-label={dict["auth.password"]} placeholder={dict["auth.password"]} className={input} />
        <button type="submit" disabled={pending} className={`${button} bg-[var(--rk-yellow)]`}>
          {pending ? dict["auth.signingIn"] : dict["auth.signIn"]}
        </button>
      </form>

      {error && (
        <p role="alert" className="mt-3 text-rose-600">
          {error}
        </p>
      )}

      <p className="mt-4 text-center">
        <LocalizedClientLink href="/account" className="underline">
          {dict["auth.create"]}
        </LocalizedClientLink>
      </p>
    </dialog>
  )
}
