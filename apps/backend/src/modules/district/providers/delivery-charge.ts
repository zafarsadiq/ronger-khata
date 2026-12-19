import {
  AbstractFulfillmentProviderService,
  Modules,
  ModuleProvider,
} from "@medusajs/framework/utils"
import { DISTRICT_MODULE } from "../index"
import DistrictModuleService from "../service"

type InjectedCradle = {
  [DISTRICT_MODULE]: DistrictModuleService
  [key: string]: unknown
}

class DeliveryChargeFulfillmentProvider extends AbstractFulfillmentProviderService {
  static identifier = "district"

  private cradle: InjectedCradle

  constructor(cradle: InjectedCradle) {
    super()
    this.cradle = cradle
  }

  async getFulfillmentOptions() {
    return [
      { id: "district-delivery" },
      { id: "district-delivery-return", is_return: true },
    ]
  }

  async validateFulfillmentData(
    _optionData: Record<string, unknown>,
    data: Record<string, unknown>
  ) {
    return data
  }

  async validateOption() {
    return true
  }

  async canCalculate() {
    return true
  }

  async calculatePrice(
    _optionData: Record<string, unknown>,
    _data: Record<string, unknown>,
    context: {
      shipping_address?: { city?: string | null }
      [key: string]: unknown
    }
  ) {
    const district = context.shipping_address?.city?.trim()
    const service: DistrictModuleService = this.cradle[DISTRICT_MODULE]
    const charge = district
      ? await service.getChargeForDistrict(district)
      : null

    return {
      calculated_amount: charge ?? 0,
      is_calculated_price_tax_inclusive: false,
    }
  }

  async createFulfillment() {
    return { data: {}, labels: [] }
  }

  async cancelFulfillment() {
    return {}
  }

  async createReturnFulfillment() {
    return { data: {}, labels: [] }
  }
}

export default ModuleProvider(Modules.FULFILLMENT, {
  services: [DeliveryChargeFulfillmentProvider],
})
