import { MedusaContainer } from "@medusajs/framework/types"
import { STICKER_MODULE } from "../modules/sticker"
import StickerModuleService from "../modules/sticker/service"
import { OptionRow, resolveOptions, ResolvedOptions } from "./options"

// Effective options for a product: its categories' choices per kind, else global.
export async function loadOptions(
  container: MedusaContainer,
  categoryIds: string[]
): Promise<ResolvedOptions> {
  const service: StickerModuleService = container.resolve(STICKER_MODULE)
  const globals = await service.listStickerOptions({ category_id: null })
  const own = categoryIds.length
    ? await service.listStickerOptions({ category_id: categoryIds })
    : []

  return resolveOptions([...globals, ...own] as OptionRow[], categoryIds)
}
