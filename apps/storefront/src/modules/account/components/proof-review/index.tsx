"use client"

import { ProofRequest } from "@lib/data/proofs"
import { AppLocale, Dictionary } from "@lib/i18n"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

import ProofCard from "./proof-card"

type Props = {
  dict: Dictionary
  locale: AppLocale
  currencyCode: string
  requests: ProofRequest[]
}

const footerLinkClass =
  "rounded-rounded bg-[var(--rk-navy)] px-5 py-3 font-semibold text-white"

export default function ProofReview({
  dict,
  locale,
  currencyCode,
  requests,
}: Props) {
  const allApproved = requests.every((r) => r.status === "approved")
  const hasLinkedOrder = requests.some((r) => r.order_id)
  const hasUnlinkedRequest = requests.some((r) => !r.order_id)

  if (!requests.length) {
    return <p className="text-ui-fg-subtle">{dict["proofs.empty"]}</p>
  }

  return (
    <div className="flex flex-col gap-y-6">
      {requests.map((r) => (
        <ProofCard
          key={r.id}
          dict={dict}
          locale={locale}
          currencyCode={currencyCode}
          request={r}
        />
      ))}

      {allApproved && (
        <div className="rounded-large bg-[var(--rk-paper)] p-5">
          <p className="mb-3 leading-relaxed">{dict["proofs.approved"]}</p>
          <div className="flex flex-wrap gap-2">
            {hasLinkedOrder && (
              <LocalizedClientLink href="/account/orders" className={footerLinkClass}>
                {dict["proofs.viewOrders"]}
              </LocalizedClientLink>
            )}
            {hasUnlinkedRequest && (
              <LocalizedClientLink href="/checkout" className={footerLinkClass}>
                {dict["proofs.toCheckout"]}
              </LocalizedClientLink>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
