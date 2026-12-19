import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { DISTRICT_MODULE } from "../../modules/district"
import DistrictModuleService from "../../modules/district/service"

export type UpdateDistrictInput = {
  id: string
  name?: string
  charge?: number | null
}

export const updateDistrictStep = createStep(
  "update-district",
  async (input: UpdateDistrictInput, { container }) => {
    const service: DistrictModuleService = container.resolve(DISTRICT_MODULE)
    let district

    try {
      district = await service.retrieveDistrictDeliveryCharge(input.id)
    } catch {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, "DISTRICT_NOT_FOUND")
    }

    const update: { id: string; name?: string; charge?: number | null } = {
      id: district.id,
    }

    if (input.name !== undefined) {
      const name = input.name.trim()

      if (!name) {
        throw new MedusaError(
          MedusaError.Types.INVALID_DATA,
          "DISTRICT_NAME_EMPTY"
        )
      }

      const districts = await service.listDistrictDeliveryCharges()
      const taken = districts.some(
        (other) =>
          other.id !== district.id &&
          other.name.trim().toLowerCase() === name.toLowerCase()
      )

      if (taken) {
        throw new MedusaError(
          MedusaError.Types.INVALID_DATA,
          "DISTRICT_NAME_TAKEN"
        )
      }

      update.name = name
    }

    if (input.charge !== undefined) {
      update.charge = input.charge
    }

    const updated = await service.updateDistrictDeliveryCharges(update)

    return new StepResponse(updated, {
      id: district.id,
      name: district.name,
      charge: district.charge,
    })
  },
  async (previous, { container }) => {
    if (!previous) {
      return
    }

    const service: DistrictModuleService = container.resolve(DISTRICT_MODULE)
    await service.updateDistrictDeliveryCharges(
      previous as unknown as Parameters<
        typeof service.updateDistrictDeliveryCharges
      >[0]
    )
  }
)
