import { model } from "@medusajs/framework/utils"

// A selectable attribute of a custom sticker: shape, cut style, finish or backing.
// Rows with `category_id = null` are the global choices. If a category has any rows
// for a kind, they replace the global choices of that kind for its products.
const StickerOption = model.define("sticker_option", {
  id: model.id().primaryKey(),
  category_id: model.text().index().nullable(),
  kind: model.enum(["shape", "cut", "finish", "backing"]),
  code: model.text(),
  label_en: model.text(),
  label_bn: model.text(),
  // Percentage added to the price before the quantity discount (split backing +10).
  surcharge_pct: model.float().default(0),
  position: model.number().default(0),
  is_default: model.boolean().default(false),
})

export default StickerOption
