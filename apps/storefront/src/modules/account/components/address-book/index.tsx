import React from "react"

import AddAddress from "../address-card/add-address"
import EditAddress from "../address-card/edit-address-modal"
import { HttpTypes } from "@medusajs/types"
import { DistrictOption } from "@modules/common/components/district-select"

type AddressBookProps = {
  customer: HttpTypes.StoreCustomer
  region: HttpTypes.StoreRegion
  districts: DistrictOption[]
}

const AddressBook: React.FC<AddressBookProps> = ({
  customer,
  region,
  districts,
}) => {
  const { addresses } = customer
  return (
    <div className="w-full">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 flex-1 mt-4">
        <AddAddress region={region} addresses={addresses} districts={districts} />
        {addresses.map((address) => {
          return (
            <EditAddress
              region={region}
              address={address}
              key={address.id}
              districts={districts}
            />
          )
        })}
      </div>
    </div>
  )
}

export default AddressBook
