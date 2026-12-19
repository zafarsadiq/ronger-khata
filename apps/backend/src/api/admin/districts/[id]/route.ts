import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { updateDistrictWorkflow } from "../../../../workflows/update-district"
import { deleteDistrictWorkflow } from "../../../../workflows/delete-district"
import { UpdateDistrictType } from "../validators"

export async function PATCH(
  req: MedusaRequest<UpdateDistrictType>,
  res: MedusaResponse
) {
  const { result } = await updateDistrictWorkflow(req.scope).run({
    input: { ...req.validatedBody, id: req.params.id },
  })

  res.json({
    district: {
      id: result.id,
      name: result.name,
      charge: result.charge,
    },
  })
}

export async function DELETE(req: MedusaRequest, res: MedusaResponse) {
  await deleteDistrictWorkflow(req.scope).run({
    input: { id: req.params.id },
  })

  res.json({ id: req.params.id, deleted: true })
}
