"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"

import { approveProof, ProofRequest, sendProofFeedback } from "@lib/data/proofs"
import {
  AppLocale,
  Dictionary,
  errorText,
  formatNumber,
  intlLocale,
} from "@lib/i18n"
import { convertToLocale } from "@lib/util/money"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

type Props = {
  dict: Dictionary
  locale: AppLocale
  currencyCode: string
  request: ProofRequest
  /** Read-only once the linked order is paid. */
  readOnly?: boolean
  /**
   * `compact` is used under a custom order item (the item already shows its
   * own dimensions, options and price) and omits the summary header.
   */
  compact?: boolean
}

export default function ProofCard({
  dict,
  locale,
  currencyCode,
  request,
  readOnly = false,
  compact = false,
}: Props) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [draft, setDraft] = useState("")
  const [error, setError] = useState("")

  const latest = request.proofs.find((p) => p.is_latest)
  const older = request.proofs.filter((p) => !p.is_latest)
  const canAct = !!latest && latest.status !== "approved" && !readOnly
  const statusLabel = dict[`status.${request.status}` as keyof Dictionary]
  const relatedHref = request.order_id
    ? `/account/orders/details/${request.order_id}`
    : "/checkout"
  const relatedLabel = request.order_id
    ? dict["proofs.viewOrder"]
    : dict["proofs.toCheckout"]

  function run(
    action: () => Promise<{ ok: boolean; code?: string }>,
    onOk?: () => void
  ) {
    startTransition(async () => {
      const res = await action()

      if (!res.ok) {
        setError(errorText(dict, res.code))
        return
      }

      setError("")
      onOk?.()
      router.refresh()
    })
  }

  return (
    <article
      className={
        compact
          ? "mt-4 border-t border-ui-border-base pt-3"
          : "rounded-large border border-ui-border-base p-5"
      }
      data-testid={compact ? "order-item-proof" : "proof-card"}
    >
      {compact ? (
        <header className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base-semi">{dict["order.proofSection"]}</h3>
          <span
            className={
              "rounded-full px-3 py-0.5 text-small-semi " +
              (request.status === "approved"
                ? "bg-emerald-600 text-white"
                : "bg-[var(--rk-yellow)] text-[var(--rk-navy)]")
            }
            data-testid="proof-status"
          >
            {statusLabel}
          </span>
        </header>
      ) : (
        <>
          <header className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-large-semi">
              {request.product_type} · {formatNumber(locale, request.width_in)}
              ″ × {formatNumber(locale, request.height_in)}″ ·{" "}
              {formatNumber(locale, request.quantity)}
            </h2>
            <span
              className={
                "rounded-full px-3 py-0.5 text-small-semi " +
                (request.status === "approved"
                  ? "bg-emerald-600 text-white"
                  : "bg-[var(--rk-yellow)] text-[var(--rk-navy)]")
              }
              data-testid="proof-status"
            >
              {statusLabel}
            </span>
          </header>
          {request.options && (
            <p className="mt-1 text-small-regular text-ui-fg-subtle">
              {Object.values(request.options)
                .map((o) => (locale === "bn" ? o.label_bn : o.label_en))
                .join(" · ")}
            </p>
          )}
          <p className="mt-1 flex flex-wrap items-center gap-x-2">
            <span>
              {convertToLocale({
                amount: request.quoted_total,
                currency_code: currencyCode,
                locale: intlLocale(locale),
                maximumFractionDigits: 0,
              })}
            </span>
            <span aria-hidden>·</span>
            <a
              href={request.artwork_url}
              target="_blank"
              rel="noreferrer"
              className="underline"
            >
              {dict["proofs.original"]}
            </a>
            <span aria-hidden>·</span>
            <LocalizedClientLink
              href={relatedHref}
              className="underline"
              data-testid="proof-related-link"
            >
              {relatedLabel}
            </LocalizedClientLink>
          </p>
        </>
      )}

      {readOnly && (
        <p
          className="mt-3 text-small-regular text-ui-fg-subtle"
          data-testid="proof-read-only"
        >
          {dict["proofs.readOnly"]}
        </p>
      )}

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
                <a
                  href={p.url}
                  target="_blank"
                  rel="noreferrer"
                  className="underline"
                >
                  {dict["proofs.version"]} {formatNumber(locale, p.version)}
                </a>
              </li>
            ))}
          </ul>
        </details>
      )}

      <section
        className="mt-4"
        aria-label={dict["proofs.conversation"]}
        data-testid="proof-conversation"
      >
        {request.messages.length > 0 && (
          <h4 className="text-base-semi mb-1">{dict["proofs.conversation"]}</h4>
        )}
        {request.messages.map((m) => (
          <p
            key={m.id}
            className={
              "my-2 border-l-4 pl-3 leading-relaxed [overflow-wrap:anywhere] " +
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

      {canAct && (
        <div className="mt-4">
          <label
            htmlFor={`fb-${request.id}`}
            className="block mb-1 text-base-semi"
          >
            {dict["proofs.feedbackLabel"]}
          </label>
          <textarea
            id={`fb-${request.id}`}
            rows={3}
            className="w-full rounded-md border border-ui-border-base p-3"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={pending || !draft.trim()}
              className="rounded-rounded border border-ui-border-base px-4 py-2 disabled:opacity-50"
              onClick={() =>
                run(
                  () => sendProofFeedback(latest.id, draft),
                  () => setDraft("")
                )
              }
            >
              {dict["proofs.send"]}
            </button>
            <button
              type="button"
              disabled={pending}
              className="rounded-rounded bg-[var(--rk-yellow)] px-4 py-2 font-semibold text-[var(--rk-navy)] disabled:opacity-50"
              onClick={() => run(() => approveProof(latest.id))}
            >
              {dict["proofs.approve"]}
            </button>
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-2 text-rose-600">
          {error}
        </p>
      )}
    </article>
  )
}
