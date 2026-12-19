import { MedusaService } from "@medusajs/framework/utils"
import DistrictDeliveryCharge from "./models/district-delivery-charge"

class DistrictModuleService extends MedusaService({
  DistrictDeliveryCharge,
}) {
  async getChargeForDistrict(name: string): Promise<number | null> {
    const normalized = name.trim().toLowerCase()

    if (!normalized) {
      return null
    }

    const districts = await this.listDistrictDeliveryCharges()

    const match = districts.find(
      (district) => district.name.trim().toLowerCase() === normalized
    )

    return match?.charge ?? null
  }
}

export default DistrictModuleService
