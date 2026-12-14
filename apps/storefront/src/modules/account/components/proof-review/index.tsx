"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import {
  approveProof,
  ProofRequest,
  sendProofFeedback,
} from "@lib/data/proofs"
import {
  AppLocale,
  Dictionary,
  errorText,
  formatNumber,
  intlLocale,
} from "@lib/i18n"
import { convertToLocale } from "@lib/util/money"

type Props = {
  dict: Dictionary
  locale: AppLocale
  countryCode: string
  currencyCode: string
  requests: ProofRequest[]
}

export default function ProofReview({
  dict,
  locale,
  countryCode,
  currencyCode,
  requests,
}: Props) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const allApproved = requests.every((r) => r.status === "approved")

  const statusKey = (s: ProofRequest["status"]) =>
    `status.${s}` as keyof Dictionary

  function run(requestId: string, action: () => Promise<{ ok: boolean; code?: string }>) {
    startTransition(async () => {
      const res = await action()
      setErrors((e) => ({
        ...e,
        [requestId]: res.ok ? "" : errorText(dict, res.code),
      }))

      if (res.ok) {
        router.refresh()
      }
    })
  }

  if (!requests.length) {
    return <p className="text-ui-fg-subtle">{dict["proofs.empty"]}</p>
  }

  return (
    <div className="flex flex-col gap-y-6">
      {requests.map((r) => {
        const latest = r.proofs.find((p) => p.is_latest)
        const older = r.proofs.filter((p) => !p.is_latest)
        const canAct = latest && latest.status !== "approved"

        return (
          <article key={r.id} className="rounded-large border border-ui-border-base p-5">
            <header className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-large-semi">
                {r.product_type} · {formatNumber(locale, r.width_in)}″ ×{" "}
                {formatNumber(locale, r.height_in)}″ · {formatNumber(locale, r.quantity)}
              </h2>
              <span
                className={
                  "rounded-full px-3 py-0.5 text-small-semi " +
                  (r.status === "approved"
                    ? "bg-emerald-600 text-white"
                    : "bg-[var(--rk-yellow)] text-[var(--rk-navy)]")
                }
              >
                {dict[statusKey(r.status)]}
              </span>
            </header>
            {r.options && (
              <p className="mt-1 text-small-regular text-ui-fg-subtle">
                {Object.values(r.options)
                  .map((o) => (locale === "bn" ? o.label_bn : o.label_en))
                  .join(" · ")}
              </p>
            )}
            <p className="mt-1">
              {convertToLocale({
                amount: r.quoted_total,
                currency_code: currencyCode,
                locale: intlLocale(locale),
                maximumFractionDigits: 0,
              })}{" "}
              ·{" "}
              <a href={r.artwork_url} target="_blank" rel="noreferrer" className="underline">
                {dict["proofs.original"]}
              </a>
            </p>

            {!latest && (
              <p className="mt-4 text-ui-fg-subtle">{dict["proofs.waiting"]}</p>
            )}

            {latest && (
              <div className="mt-4">
                <p className="text-base-semi">
                  {dict["proofs.latest"]} · {dict["proofs.version"]}{" "}
                  {formatNumber(locale, latest.version)}
                </p>
                <a
                  href={latest.url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 grid place-items-center rounded-rounded bg-[var(--rk-navy)] p-3"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={latest.url} alt="" className="max-h-72 rounded-base" />
                  <span className="mt-2 text-small-regular text-white/80 underline">
                    {dict["proofs.open"]}
                  </span>
                </a>
              </div>
            )}

            {older.length > 0 && (
              <details className="mt-4">
                <summary className="cursor-pointer text-base-semi">
                  {dict["proofs.history"]}
                </summary>
                <ul className="mt-2 flex flex-col gap-1">
                  {older.map((p) => (
                    <li key={p.id}>
                      <a href={p.url} target="_blank" rel="noreferrer" className="underline">
                        {dict["proofs.version"]} {formatNumber(locale, p.version)}
                      </a>
                    </li>
                  ))}
                </ul>
              </details>
            )}

            {r.messages.length > 0 && (
              <section className="mt-4" aria-label={dict["proofs.conversation"]}>
                {r.messages.map((m) => (
                  <p
                    key={m.id}
                    className={
                      "my-2 border-l-4 pl-3 " +
                      (m.author_type === "staff"
                        ? "border-[var(--rk-yellow)]"
                        : "border-ui-border-base")
                    }
                  >
                    <b>
                      {m.author_type === "staff"
                        ? dict["proofs.team"]
                        : dict["proofs.you"]}
                      :
                    </b>{" "}
                    {m.body}
                  </p>
                ))}
              </section>
            )}

            {canAct && (
              <div className="mt-4">
                <label htmlFor={`fb-${r.id}`} className="block mb-1 text-base-semi">
                  {dict["proofs.feedbackLabel"]}
                </label>
                <textarea
                  id={`fb-${r.id}`}
                  rows={3}
                  className="w-full rounded-md border border-ui-border-base p-3"
                  value={drafts[r.id] ?? ""}
                  onChange={(e) => setDrafts({ ...drafts, [r.id]: e.target.value })}
                />
                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={pending || !drafts[r.id]?.trim()}
                    className="rounded-rounded border border-ui-border-base px-4 py-2 disabled:opacity-50"
                    onClick={() =>
                      run(r.id, async () => {
                        const res = await sendProofFeedback(latest.id, drafts[r.id])
                        if (res.ok) setDrafts({ ...drafts, [r.id]: "" })
                        return res
                      })
                    }
                  >
                    {dict["proofs.send"]}
                  </button>
                  <button
                    type="button"
                    disabled={pending}
                    className="rounded-rounded bg-[var(--rk-yellow)] px-4 py-2 font-semibold text-[var(--rk-navy)] disabled:opacity-50"
                    onClick={() => run(r.id, () => approveProof(latest.id))}
                  >
                    {dict["proofs.approve"]}
                  </button>
                </div>
              </div>
            )}

            {errors[r.id] && (
              <p role="alert" className="mt-2 text-rose-600">
                {errors[r.id]}
              </p>
            )}
          </article>
        )
      })}

      {allApproved && (
        <div className="rounded-large bg-[var(--rk-paper)] p-5">
          <p className="mb-3">{dict["proofs.approved"]}</p>
          <button
            type="button"
            className="rounded-rounded bg-[var(--rk-navy)] px-5 py-3 font-semibold text-white"
            onClick={() => router.push(`/${countryCode}/cart`)}
          >
            {dict["proofs.toCheckout"]}
          </button>
        </div>
      )}
    </div>
  )
}
