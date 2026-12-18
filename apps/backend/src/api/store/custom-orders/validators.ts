import { z } from "@medusajs/framework/zod"

export const PostCustomOrderPaymentSession = z.object({
  provider_id: z.string().min(1),
  data: z.record(z.string(), z.unknown()).optional(),
})
export type PostCustomOrderPaymentSessionType = z.infer<
  typeof PostCustomOrderPaymentSession
>

export const PostCustomOrderPaymentSessionClientData = z.object({
  client_data: z.record(z.string(), z.unknown()),
})
export type PostCustomOrderPaymentSessionClientDataType = z.infer<
  typeof PostCustomOrderPaymentSessionClientData
>

export const PostCustomOrderPay = z.object({
  payment_session_id: z.string().min(1).optional(),
})
export type PostCustomOrderPayType = z.infer<typeof PostCustomOrderPay>
