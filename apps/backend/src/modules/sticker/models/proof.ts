import { model } from "@medusajs/framework/utils"

// One row per proof version of a request. Old versions are kept (status
// "superseded") so staff can review the full revision history.
const Proof = model.define("proof", {
  id: model.id().primaryKey(),
  proof_request_id: model.text().index(),
  cart_id: model.text().index(),
  line_item_id: model.text().index(),
  customer_id: model.text().index(),
  version: model.number().default(1),
  // Private file key in the File module. Never expose it directly.
  file_key: model.text(),
  is_latest: model.boolean().default(true),
  status: model
    .enum(["proof_ready", "changes_requested", "approved", "superseded"])
    .default("proof_ready"),
  approved_at: model.dateTime().nullable(),
  approved_by: model.text().nullable(),
})

export default Proof
