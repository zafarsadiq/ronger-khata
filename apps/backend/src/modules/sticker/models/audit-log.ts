import { model } from "@medusajs/framework/utils"

const AuditLog = model.define("sticker_audit_log", {
  id: model.id().primaryKey(),
  entity: model.text().index(),
  entity_id: model.text().index(),
  action: model.text(),
  actor_id: model.text(),
  data: model.json().nullable(),
})

export default AuditLog
