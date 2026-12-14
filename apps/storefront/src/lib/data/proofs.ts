"use server"

import { sdk } from "@lib/config"
import { revalidatePath } from "next/cache"
import { getAuthHeaders } from "./cookies"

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
    .then(() => {
      revalidatePath("/[countryCode]/account/proofs", "page")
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
    .then(() => {
      revalidatePath("/[countryCode]/account/proofs", "page")
      return { ok: true }
    })
    .catch((e) => ({ ok: false, code: (e as Error).message }))
}
