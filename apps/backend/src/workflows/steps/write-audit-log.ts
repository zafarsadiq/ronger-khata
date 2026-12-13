import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { STICKER_MODULE } from "../../modules/sticker"
import StickerModuleService from "../../modules/sticker/service"

export type WriteAuditLogInput = {
  entity: string
  entity_id: string
  action: string
  actor_id: string
  data?: Record<string, unknown>
}

export const writeAuditLogStep = createStep(
  "write-audit-log",
  async (input: WriteAuditLogInput, { container }) => {
    const service: StickerModuleService = container.resolve(STICKER_MODULE)
    const row = await service.createAuditLogs({
      ...input,
      data: input.data ?? null,
    })

    return new StepResponse(row, row.id)
  },
  async (id, { container }) => {
    if (!id) {
      return
    }

    const service: StickerModuleService = container.resolve(STICKER_MODULE)
    await service.deleteAuditLogs(id)
  }
)
