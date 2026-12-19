import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { DISTRICT_MODULE } from "../../modules/district"
import DistrictModuleService from "../../modules/district/service"

export type CreateDistrictInput = {
  name: string
  charge: number | null
}

export const createDistrictStep = createStep(
  "create-district",
  async (input: CreateDistrictInput, { container }) => {
    const service: DistrictModuleService = container.resolve(DISTRICT_MODULE)
    const name = input.name.trim()
    const districts = await service.listDistrictDeliveryCharges()
    const taken = districts.some(
      (district) => district.name.trim().toLowerCase() === name.toLowerCase()
    )

    if (taken) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "DISTRICT_NAME_TAKEN"
      )
    }

    const created = await service.createDistrictDeliveryCharges({
      name,
      charge: input.charge,
    })

    return new StepResponse(created, created.id)
  },
  async (id, { container }) => {
    if (!id) {
      return
    }

    const service: DistrictModuleService = container.resolve(DISTRICT_MODULE)
    await service.deleteDistrictDeliveryCharges(id)
  }
)
