"use server"

import { sdk } from "@lib/config"
import {
  PAYMENT_STATUS_CAPTURED,
  PAYMENT_STATUS_PENDING_AUTHORIZATION,
  readCustomOrderState,
} from "@lib/util/custom-order"
import { getAuthHeaders } from "./cookies"
import { revalidateOrderViews } from "./revalidate"

export type OrderPaymentSession = {
  id: string
  provider_id: string
  status: string
  amount?: number
  currency_code?: string
  data?: Record<string, unknown>
}

export type OrderPaymentCollection = {
  id: string
  status?: string
  amount?: number
  currency_code?: string
  payment_sessions?: OrderPaymentSession[]
}

type OrderPaymentSessionResponse = {
  payment_collection: OrderPaymentCollection
  payment_session: OrderPaymentSession | null
}

type PayOrderResponse = {
  order?: {
    metadata?: Record<string, unknown> | null
    payment_status?: string | null
  } | null
  payment?: unknown
  payment_session?: {
    id: string
    provider_id: string
    status: string
  } | null
  status?: string
}

export type OrderPaymentResult<T = Record<string, never>> =
  | ({ ok: true } & T)
  | { ok: false; code: string }

export type OrderAdyenPaymentResult =
  | { ok: true; status: typeof PAYMENT_STATUS_CAPTURED }
  | { ok: true; status: "pending" }
  | {
      ok: true
      status: "action"
      resultCode: string
      action: Record<string, unknown>
    }
  | { ok: false; code: string }

const codeOf = (error: unknown) => (error as Error)?.message || "GENERIC"

/**
 * Creates (or reuses) the order payment collection for the full order total and
 * starts a payment session with the chosen region provider. Provider IDs and
 * session data pass through unchanged, so Stripe-like, Adyen and manual
 * providers keep their existing handling.
 */
export async function createOrderPaymentSession(
  orderId: string,
  providerId: string,
  data?: Record<string, unknown>
): Promise<OrderPaymentResult<OrderPaymentSessionResponse>> {
  const headers = await getAuthHeaders()

  if (!("authorization" in headers)) {
    return { ok: false, code: "LOGIN_REQUIRED" }
  }

  try {
    const res = await sdk.client.fetch<OrderPaymentSessionResponse>(
      `/store/custom-orders/${orderId}/payment-sessions`,
      {
        method: "POST",
        body: data ? { provider_id: providerId, data } : { provider_id: providerId },
        headers,
      }
    )

    return {
      ok: true,
      payment_collection: res.payment_collection,
      payment_session: res.payment_session,
    }
  } catch (e) {
    return { ok: false, code: codeOf(e) }
  }
}

/** Merges client-side payment data into the order's own payment session. */
export async function updateOrderPaymentSession(
  orderId: string,
  sessionId: string,
  clientData: Record<string, unknown>
): Promise<OrderPaymentResult<OrderPaymentSessionResponse>> {
  const headers = await getAuthHeaders()

  if (!("authorization" in headers)) {
    return { ok: false, code: "LOGIN_REQUIRED" }
  }

  try {
    const res = await sdk.client.fetch<OrderPaymentSessionResponse>(
      `/store/custom-orders/${orderId}/payment-sessions/${sessionId}`,
      {
        method: "POST",
        body: { client_data: clientData },
        headers,
      }
    )

    return {
      ok: true,
      payment_collection: res.payment_collection,
      payment_session: res.payment_session,
    }
  } catch (e) {
    return { ok: false, code: codeOf(e) }
  }
}

/**
 * Reads the order's current payment state for off-site payment returns, so a
 * payment that already completed (for example from a webhook or a double
 * return) goes straight to confirmation instead of trying to pay again.
 */
export async function fetchOrderPaymentState(
  orderId: string
): Promise<OrderPaymentResult<{ paid: boolean }>> {
  const headers = await getAuthHeaders()

  if (!("authorization" in headers)) {
    return { ok: false, code: "LOGIN_REQUIRED" }
  }

  try {
    const res = await sdk.client.fetch<{
      order: {
        metadata?: Record<string, unknown> | null
        payment_status?: string | null
      }
    }>(`/store/orders/${orderId}`, {
      method: "GET",
      query: { fields: "id,payment_status,metadata" },
      headers,
      cache: "no-store",
    })

    return {
      ok: true,
      paid:
        readCustomOrderState(res.order?.metadata) === "paid" ||
        res.order?.payment_status === PAYMENT_STATUS_CAPTURED,
    }
  } catch (e) {
    return { ok: false, code: codeOf(e) }
  }
}

/** Loads the order's current payment collection with its sessions' data. */
export async function fetchOrderPaymentCollection(
  orderId: string
): Promise<OrderPaymentResult<{ payment_collection: OrderPaymentCollection }>> {
  const headers = await getAuthHeaders()

  if (!("authorization" in headers)) {
    return { ok: false, code: "LOGIN_REQUIRED" }
  }

  try {
    const res = await sdk.client.fetch<{
      payment_collection: OrderPaymentCollection
    }>(`/store/custom-orders/${orderId}/payment-collection`, {
      method: "POST",
      body: {},
      headers,
    })

    return { ok: true, payment_collection: res.payment_collection }
  } catch (e) {
    return { ok: false, code: codeOf(e) }
  }
}

/**
 * Authorizes and captures the existing order's payment session. Returns
 * `paid: true` once the order has moved to paid; the raw backend error code is
 * kept for `errorText`.
 */
export async function payCustomOrder(
  orderId: string,
  paymentSessionId?: string
): Promise<OrderPaymentResult<{ paid: boolean; status: string }>> {
  const headers = await getAuthHeaders()

  if (!("authorization" in headers)) {
    return { ok: false, code: "LOGIN_REQUIRED" }
  }

  try {
    const res = await sdk.client.fetch<PayOrderResponse>(
      `/store/custom-orders/${orderId}/pay`,
      {
        method: "POST",
        body: paymentSessionId ? { payment_session_id: paymentSessionId } : {},
        headers,
      }
    )

    const paid =
      res.status === PAYMENT_STATUS_CAPTURED ||
      res.order?.payment_status === PAYMENT_STATUS_CAPTURED ||
      readCustomOrderState(res.order?.metadata) === "paid"

    if (paid) {
      await revalidateOrderViews()
    }

    return {
      ok: true,
      paid,
      status:
        res.status ??
        (paid
          ? PAYMENT_STATUS_CAPTURED
          : PAYMENT_STATUS_PENDING_AUTHORIZATION),
    }
  } catch (e) {
    return { ok: false, code: codeOf(e) }
  }
}

/**
 * Adyen flow: passes the Drop-in data to the order's Adyen payment session and
 * pays the order. A `requires_more` session returns the action Drop-in has to
 * handle (such as a 3D Secure challenge); a refusal is `PAYMENT_DECLINED`.
 */
export async function submitAdyenOrderPayment(
  orderId: string,
  sessionId: string,
  clientData: Record<string, unknown>
): Promise<OrderAdyenPaymentResult> {
  const updated = await updateOrderPaymentSession(orderId, sessionId, clientData)

  if (!updated.ok) {
    return { ok: false, code: updated.code }
  }

  const paid = await payCustomOrder(orderId, sessionId)

  if (paid.ok) {
    return paid.paid
      ? { ok: true, status: PAYMENT_STATUS_CAPTURED }
      : { ok: true, status: "pending" }
  }

  // Payment authorization needed another action from the shopper (for example
  // a 3D Secure challenge) or was refused. Read the session to tell which.
  const collection = await fetchOrderPaymentCollection(orderId)

  if (collection.ok) {
    const session = collection.payment_collection.payment_sessions?.find(
      (s) => s.id === sessionId
    )
    const action = session?.data?.action

    if (session?.status === "requires_more" && action) {
      return {
        ok: true,
        status: "action",
        resultCode: String(session.data?.result_code ?? "IdentifyShopper"),
        action: action as Record<string, unknown>,
      }
    }

    if (session?.status === "error") {
      return { ok: false, code: "PAYMENT_DECLINED" }
    }
  }

  return { ok: false, code: paid.code }
}
