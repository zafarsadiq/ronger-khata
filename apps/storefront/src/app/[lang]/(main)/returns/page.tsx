import { Metadata } from "next"
import { DEFAULT_COUNTRY_CODE } from "@lib/util/lang"

import { getStorePolicies } from "@lib/data/store-policies"
import { PoliciesUnavailable, PolicyPage } from "@modules/policies/templates"


export const metadata: Metadata = {
  title: "Return policy",
  description: "How to return items and get a refund.",
}

export default async function ReturnsPage() {
  const countryCode = DEFAULT_COUNTRY_CODE
  const { current } = await getStorePolicies(countryCode)

  return (
    <PolicyPage title="Return policy">
      {current ? (
        <>
          <p>
            You can return items within {current.returnWindowDays} days of
            delivery. Items are returned by mail.
          </p>
          <p>
            {current.freeReturns
              ? "Return shipping is free."
              : "Return shipping costs are paid by the customer."}
          </p>
        </>
      ) : (
        <PoliciesUnavailable />
      )}
    </PolicyPage>
  )
}
