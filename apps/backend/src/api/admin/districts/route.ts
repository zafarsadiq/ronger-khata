import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { DISTRICT_MODULE } from "../../../modules/district"
import DistrictModuleService from "../../../modules/district/service"
import { createDistrictWorkflow } from "../../../workflows/create-district"
import { CreateDistrictType } from "./validators"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const service: DistrictModuleService = req.scope.resolve(DISTRICT_MODULE)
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

export async function POST(
  req: MedusaRequest<CreateDistrictType>,
  res: MedusaResponse
) {
  const { result } = await createDistrictWorkflow(req.scope).run({
    input: req.validatedBody,
  })

  res.json({
    district: {
      id: result.id,
      name: result.name,
      charge: result.charge,
    },
  })
}
