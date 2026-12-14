import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { OptionKind, validateOptionSet } from "../../lib/options"
import { STICKER_MODULE } from "../../modules/sticker"
import StickerModuleService from "../../modules/sticker/service"

export type ReplaceStickerOptionsInput = {
  // null = the global choices
  category_id: string | null
  kind: OptionKind
  // An empty list removes the set (a category then inherits the global one).
  options: {
    code: string
    label_en: string
    label_bn: string
    surcharge_pct: number
    is_default: boolean
  }[]
}

type Row = Omit<
  Awaited<ReturnType<StickerModuleService["listStickerOptions"]>>[number],
  "id" | "created_at" | "updated_at" | "deleted_at" | "raw_surcharge_pct"
>

export const replaceStickerOptionsStep = createStep(
  "replace-sticker-options",
  async (input: ReplaceStickerOptionsInput, { container }) => {
    const error = validateOptionSet(input.options)

    if (error) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, error)
    }

    const service: StickerModuleService = container.resolve(STICKER_MODULE)
    const old = await service.listStickerOptions({
      category_id: input.category_id,
      kind: input.kind,
    })

    if (old.length) {
      await service.deleteStickerOptions(old.map((o) => o.id))
    }

    const created = input.options.length
      ? await service.createStickerOptions(
          input.options.map((o, position) => ({
            ...o,
            category_id: input.category_id,
            kind: input.kind,
            position,
          }))
        )
      : []

    return new StepResponse(created, {
      created_ids: created.map((c) => c.id),
      old: old.map(
        ({ id: _id, created_at, updated_at, deleted_at, ...rest }) => rest as unknown as Row
      ),
    })
  },
  async (comp, { container }) => {
    if (!comp) {
      return
    }

    const service: StickerModuleService = container.resolve(STICKER_MODULE)

    if (comp.created_ids.length) {
      await service.deleteStickerOptions(comp.created_ids)
    }

    if (comp.old.length) {
      await service.createStickerOptions(
        comp.old as unknown as Parameters<typeof service.createStickerOptions>[0]
      )
    }
  }
)
