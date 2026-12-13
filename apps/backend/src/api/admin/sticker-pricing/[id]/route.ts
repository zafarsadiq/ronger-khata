import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { deletePricingRuleWorkflow } from "../../../../workflows/delete-pricing-rule"

// Remove a category override. The global rule cannot be deleted.
export async function DELETE(req: MedusaRequest, res: MedusaResponse) {
  await deletePricingRuleWorkflow(req.scope).run({
    input: { id: req.params.id },
  })

  res.json({ id: req.params.id, deleted: true })
}
