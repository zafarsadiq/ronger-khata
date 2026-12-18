import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

export const PAYMENT_COLLECTION_VIEW_FIELDS = [
  "id",
  "status",
  "amount",
  "authorized_amount",
  "captured_amount",
  "currency_code",
  "completed_at",
  "metadata",
  "payment_sessions.id",
  "payment_sessions.provider_id",
  "payment_sessions.status",
  "payment_sessions.amount",
  "payment_sessions.currency_code",
  "payment_sessions.data",
  "payment_sessions.authorized_at",
  "payment_sessions.payment.id",
  "payment_sessions.payment.amount",
  "payment_sessions.payment.currency_code",
  "payment_sessions.payment.provider_id",
  "payment_sessions.payment.captured_at",
  "payment_sessions.payment.canceled_at",
]

export async function loadPaymentCollection(scope: any, id: string) {
  const query = scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "payment_collection",
    fields: PAYMENT_COLLECTION_VIEW_FIELDS,
    filters: { id },
  })

  return data[0] ?? null
}

export function findPaymentSession(
  paymentCollection: any,
  sessionId: string | null
) {
  if (!sessionId) {
    return null
  }

  return (
    (paymentCollection?.payment_sessions ?? []).find(
      (session: any) => session.id === sessionId
    ) ?? null
  )
}
