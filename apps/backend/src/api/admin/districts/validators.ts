import { z } from "@medusajs/framework/zod"

export const CreateDistrict = z.object({
  name: z.string().trim().min(1),
  charge: z.number().min(0).nullable().default(null),
})
export type CreateDistrictType = z.infer<typeof CreateDistrict>

export const UpdateDistrict = z.object({
  name: z.string().trim().min(1).optional(),
  charge: z.number().min(0).nullable().optional(),
})
export type UpdateDistrictType = z.infer<typeof UpdateDistrict>
