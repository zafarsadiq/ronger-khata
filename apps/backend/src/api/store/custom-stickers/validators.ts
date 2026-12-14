import { z } from "@medusajs/framework/zod"

export const PostQuote = z.object({
  variant_id: z.string().min(1),
  width_in: z.number().positive(),
  height_in: z.number().positive(),
  quantity: z.number().int().min(1),
  options: z.record(z.string(), z.string()).default({}),
})
export type PostQuoteType = z.infer<typeof PostQuote>

export const PostQuantityPrices = z.object({
  variant_id: z.string().min(1),
  width_in: z.number().positive(),
  height_in: z.number().positive(),
  options: z.record(z.string(), z.string()).default({}),
})
export type PostQuantityPricesType = z.infer<typeof PostQuantityPrices>

export const PostUploadUrl = z.object({
  filename: z.string().min(1).max(200),
  mime_type: z.string().min(1),
  size: z.number().int().positive(),
})
export type PostUploadUrlType = z.infer<typeof PostUploadUrl>

export const PostCartItem = z.object({
  cart_id: z.string().min(1),
  variant_id: z.string().min(1),
  width_in: z.number().positive(),
  height_in: z.number().positive(),
  quantity: z.number().int().min(1),
  artwork_key: z.string().min(1),
  artwork_filename: z.string().max(200).optional(),
  options: z.record(z.string(), z.string()).default({}),
})
export type PostCartItemType = z.infer<typeof PostCartItem>
