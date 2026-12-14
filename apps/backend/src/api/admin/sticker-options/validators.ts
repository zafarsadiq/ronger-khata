import { z } from "@medusajs/framework/zod"

// category_id null or missing = global choices. An empty `options` list removes
// the set (a category then inherits the global choices for that kind).
export const PutStickerOptions = z.object({
  category_id: z.string().nullable().default(null),
  kind: z.enum(["shape", "cut", "finish", "backing"]),
  options: z.array(
    z.object({
      code: z.string().min(1).max(40),
      label_en: z.string().min(1).max(80),
      label_bn: z.string().min(1).max(80),
      surcharge_pct: z.number().min(0).max(100).default(0),
      is_default: z.boolean().default(false),
    })
  ),
})
export type PutStickerOptionsType = z.infer<typeof PutStickerOptions>
