"use server"

import { sdk } from "@lib/config"
import { revalidatePath, revalidateTag } from "next/cache"
import { getAuthHeaders, getCacheTag } from "./cookies"

export type ProofVersion = {
  id: string
  version: number
  status: "proof_ready" | "changes_requested" | "approved" | "superseded"
  is_latest: boolean
  approved_at: string | null
  created_at: string
  url: string
}

export type ProofMessage = {
  id: string
  author_type: "customer" | "staff"
  body: string
  created_at: string
}

export type ProofRequest = {
  id: string
  order_id: string | null
  line_item_id: string | null
  cart_id: string | null
  artwork_filename: string | null
  product_type: string
  width_in: number
  height_in: number
  quantity: number
  quoted_total: number
  options: Record<
    string,
    { code: string; label_en: string; label_bn: string; surcharge_pct: number }
  > | null
  status: "awaiting_proof" | ProofVersion["status"]
  artwork_url: string
  proofs: ProofVersion[]
  messages: ProofMessage[]
}

export async function listProofRequests(): Promise<ProofRequest[]> {
  const headers = await getAuthHeaders()

  return sdk.client
    .fetch<{ proof_requests: ProofRequest[] }>("/store/proofs", {
      method: "GET",
      headers,
      cache: "no-store", // presigned URLs and statuses must be fresh
    })
    .then(({ proof_requests }) => proof_requests)
    .catch(() => [])
}

/** Proof Requests linked to one order, used by the order detail page. */
export async function listProofRequestsForOrder(
  orderId: string
): Promise<ProofRequest[]> {
  const requests = await listProofRequests()

  return requests.filter((r) => r.order_id === orderId)
}

// A proof action can change the order's custom state (Awaiting Proof ->
// Awaiting Payment), the feedback conversation and the order lists. Clear every
// view that renders them, including the cached order fetches.
async function revalidateProofViews() {
  revalidatePath("/[lang]/account/proofs", "page")
  revalidatePath("/[lang]/account/orders", "page")
  revalidatePath("/[lang]/account/orders/details/[id]", "page")
  revalidatePath("/[lang]/order/[id]/confirmed", "page")

  const orderCacheTag = await getCacheTag("orders")
  if (orderCacheTag) {
    revalidateTag(orderCacheTag, { expire: 0 })
  }
}

export async function sendProofFeedback(
  proofId: string,
  body: string
): Promise<{ ok: boolean; code?: string }> {
  const headers = await getAuthHeaders()

  return sdk.client
    .fetch(`/store/proofs/${proofId}/feedback`, {
      method: "POST",
      body: { body },
      headers,
    })
    .then(async () => {
      await revalidateProofViews()
      return { ok: true }
    })
    .catch((e) => ({ ok: false, code: (e as Error).message }))
}

export async function approveProof(
  proofId: string
): Promise<{ ok: boolean; code?: string }> {
  const headers = await getAuthHeaders()

  return sdk.client
    .fetch(`/store/proofs/${proofId}/approve`, { method: "POST", headers })
    .then(async () => {
      await revalidateProofViews()
      return { ok: true }
    })
    .catch((e) => ({ ok: false, code: (e as Error).message }))
}
