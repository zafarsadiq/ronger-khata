import { model } from "@medusajs/framework/utils"

const DistrictDeliveryCharge = model.define("district_delivery_charge", {
  id: model.id().primaryKey(),
  name: model.text().index(),
  // Delivery charge in BDT (major units). Null means the charge is not set yet.
  charge: model.float().nullable(),
})

export default DistrictDeliveryCharge
