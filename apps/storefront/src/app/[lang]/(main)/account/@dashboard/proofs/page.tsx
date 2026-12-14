import { listProofRequests } from "@lib/data/proofs"
import { getRegion } from "@lib/data/regions"
import { getDictionary } from "@lib/i18n"
import ProofReview from "@modules/account/components/proof-review"
import { Metadata } from "next"
import { DEFAULT_COUNTRY_CODE } from "@lib/util/lang"

export const metadata: Metadata = {
  title: "Proofs",
}

export default async function ProofsPage(props: {
  params: Promise<{ lang: string }>
}) {
  const { lang } = await props.params
  const [{ dict, locale }, region, requests] = await Promise.all([
    getDictionary(),
    getRegion(DEFAULT_COUNTRY_CODE),
    listProofRequests(),
  ])

  return (
    <div className="w-full" data-testid="proofs-page-wrapper">
      <h1 className="text-2xl-semi mb-8">{dict["proofs.title"]}</h1>
      <ProofReview
        dict={dict}
        locale={locale}
        lang={lang}
        currencyCode={region?.currency_code ?? "bdt"}
        requests={requests}
      />
    </div>
  )
}
