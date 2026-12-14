import { model } from "@medusajs/framework/utils"

// Created when a customer submits a custom sticker for proof preparation. It
// snapshots the configuration and keeps the original artwork key. Its state is
// derived: no proofs yet means "awaiting proof", otherwise the latest proof's status.
const ProofRequest = model.define("proof_request", {
  id: model.id().primaryKey(),
  cart_id: model.text().index(),
  order_id: model.text().nullable(),
  line_item_id: model.text().nullable(),
  customer_id: model.text().index(),
  product_type: model.text(),
  width_in: model.float(),
  height_in: model.float(),
  quantity: model.number(),
  quoted_total: model.float(),
  // Original artwork, preserved untouched in private storage.
  artwork_key: model.text(),
  artwork_filename: model.text().nullable(),
  // Chosen shape, cut, finish and backing: { kind: { code, label_en, label_bn, surcharge_pct } }
  options: model.json().nullable(),
})

export default ProofRequest
