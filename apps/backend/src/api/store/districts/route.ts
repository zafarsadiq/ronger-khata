import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { DISTRICT_MODULE } from "../../../modules/district"
import DistrictModuleService from "../../../modules/district/service"

export async function GET(_req: MedusaRequest, res: MedusaResponse) {
  const service: DistrictModuleService = _req.scope.resolve(DISTRICT_MODULE)
  const districts = await service.listDistrictDeliveryCharges(
    {},
    { order: { name: "ASC" } }
  )

  res.json({
    districts: districts.map((district) => ({
      id: district.id,
      name: district.name,
      charge: district.charge,
    })),
  })
}
