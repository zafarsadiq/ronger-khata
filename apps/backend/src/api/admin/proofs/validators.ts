import { z } from "@medusajs/framework/zod"

export const PostProofUploadUrl = z.object({
  filename: z.string().min(1).max(200),
  mime_type: z.string().min(1),
  size: z.number().int().positive(),
})
export type PostProofUploadUrlType = z.infer<typeof PostProofUploadUrl>

export const PostProofVersion = z.object({
  file_key: z.string().min(1),
})
export type PostProofVersionType = z.infer<typeof PostProofVersion>

export const PostProofReply = z.object({
  body: z.string().trim().min(1).max(4000),
})
export type PostProofReplyType = z.infer<typeof PostProofReply>
