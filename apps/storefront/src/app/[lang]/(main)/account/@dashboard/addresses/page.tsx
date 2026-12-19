import { Metadata } from "next"
import { notFound } from "next/navigation"
import { DEFAULT_COUNTRY_CODE } from "@lib/util/lang"

import AddressBook from "@modules/account/components/address-book"

import { getRegion } from "@lib/data/regions"
import { retrieveCustomer } from "@lib/data/customer"
import { listDistricts } from "@lib/data/districts"

export const metadata: Metadata = {
  title: "Addresses",
  description: "View your addresses",
}

export default async function Addresses() {
  const countryCode = DEFAULT_COUNTRY_CODE
  const customer = await retrieveCustomer()
  const region = await getRegion(countryCode)
  const districts = await listDistricts()

  if (!customer || !region) {
    notFound()
  }

  return (
    <div className="w-full" data-testid="addresses-page-wrapper">
      <div className="mb-8 flex flex-col gap-y-4">
        <h1 className="text-2xl-semi">Shipping Addresses</h1>
        <p className="text-base-regular">
          View and update your shipping addresses, you can add as many as you
          like. Saving your addresses will make them available during checkout.
        </p>
      </div>
      <AddressBook customer={customer} region={region} districts={districts} />
    </div>
  )
}
