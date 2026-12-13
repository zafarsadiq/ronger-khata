import { z } from "@medusajs/framework/zod"

export const PostProofFeedback = z.object({
  body: z.string().trim().min(1).max(4000),
})
export type PostProofFeedbackType = z.infer<typeof PostProofFeedback>
