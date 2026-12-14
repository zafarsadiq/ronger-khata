import { MedusaService } from "@medusajs/framework/utils"
import AuditLog from "./models/audit-log"
import PricingRule from "./models/pricing-rule"
import StickerOption from "./models/sticker-option"
import Proof from "./models/proof"
import ProofMessage from "./models/proof-message"
import ProofRequest from "./models/proof-request"

class StickerModuleService extends MedusaService({
  PricingRule,
  StickerOption,
  Proof,
  ProofRequest,
  ProofMessage,
  AuditLog,
}) {
  /** True only when the latest proof version of the line item is approved. */
  async isLineItemApproved(lineItemId: string): Promise<boolean> {
    const [latest] = await this.listProofs({
      line_item_id: lineItemId,
      is_latest: true,
    })

    return !!latest && latest.status === "approved"
  }
}

export default StickerModuleService
