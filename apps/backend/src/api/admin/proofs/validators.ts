import { z } from "@medusajs/framework/zod"

export const PostProofVersion = z.object({
  file_key: z.string().min(1),
})
export type PostProofVersionType = z.infer<typeof PostProofVersion>

export const PostProofReply = z.object({
  body: z.string().trim().min(1).max(4000),
})
export type PostProofReplyType = z.infer<typeof PostProofReply>
