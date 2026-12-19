import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { DISTRICT_MODULE } from "../../modules/district"
import DistrictModuleService from "../../modules/district/service"

export const deleteDistrictStep = createStep(
  "delete-district",
  async (input: { id: string }, { container }) => {
    const service: DistrictModuleService = container.resolve(DISTRICT_MODULE)
    let district

    try {
      district = await service.retrieveDistrictDeliveryCharge(input.id)
    } catch {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, "DISTRICT_NOT_FOUND")
    }

    await service.deleteDistrictDeliveryCharges(district.id)

    return new StepResponse(true, {
      name: district.name,
      charge: district.charge,
    })
  },
  async (previous, { container }) => {
    if (!previous) {
      return
    }

    const service: DistrictModuleService = container.resolve(DISTRICT_MODULE)
    await service.createDistrictDeliveryCharges(previous)
  }
)
