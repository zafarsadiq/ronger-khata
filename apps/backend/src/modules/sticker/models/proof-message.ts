import { model } from "@medusajs/framework/utils"

// Operational revision conversation for one request, across all proof versions.
// This is not the same thing as public product reviews.
const ProofMessage = model.define("proof_message", {
  id: model.id().primaryKey(),
  proof_request_id: model.text().index(),
  proof_id: model.text().nullable(),
  author_type: model.enum(["customer", "staff"]),
  author_id: model.text(),
  body: model.text(),
})

export default ProofMessage
