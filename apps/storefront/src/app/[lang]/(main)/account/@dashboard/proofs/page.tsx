import { listProofRequests } from "@lib/data/proofs"
import { getDictionary } from "@lib/i18n"
import ProofReview from "@modules/account/components/proof-review"
import { Metadata } from "next"
import { STORE_CURRENCY_CODE } from "@lib/util/lang"

export const metadata: Metadata = {
  title: "Proofs",
}

export default async function ProofsPage(props: {
  params: Promise<{ lang: string }>
}) {
  const { lang } = await props.params
  const [{ dict, locale }, requests] = await Promise.all([
    getDictionary(),
    listProofRequests(),
  ])

  return (
    <div className="w-full" data-testid="proofs-page-wrapper">
      <h1 className="text-2xl-semi mb-8">{dict["proofs.title"]}</h1>
      <ProofReview
        dict={dict}
        locale={locale}
        lang={lang}
        currencyCode={STORE_CURRENCY_CODE}
        requests={requests}
      />
    </div>
  )
}
