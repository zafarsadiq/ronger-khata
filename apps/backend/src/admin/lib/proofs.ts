import { sdk } from "./client"

export type ProofStatus =
  | "proof_ready"
  | "changes_requested"
  | "approved"
  | "superseded"

export type ProofRequestStatus = ProofStatus | "awaiting_proof"

export type ProofVersion = {
  id: string
  proof_request_id: string
  version: number
  is_latest: boolean
  status: ProofStatus
  approved_at: string | null
  approved_by: string | null
  url: string
  created_at?: string
}

export type ProofMessage = {
  id: string
  proof_request_id: string
  proof_id: string | null
  author_type: "customer" | "staff"
  author_id: string
  body: string
  created_at: string
}

export type ProofOption = {
  code: string
  label_en: string
  label_bn: string
  surcharge_pct: number
}

export type ProofRequest = {
  id: string
  cart_id: string
  order_id: string | null
  line_item_id: string | null
  customer_id: string
  product_type: string
  width_in: number
  height_in: number
  quantity: number
  quoted_total: number
  artwork_filename: string | null
  options: Record<string, ProofOption> | null
  status: ProofRequestStatus
  artwork_url: string
  proofs: ProofVersion[]
  messages: ProofMessage[]
  created_at?: string
}

export const proofsQueryKey = (orderId: string) =>
  ["order-proofs", orderId] as const

export async function listProofRequestsForOrder(
  orderId: string
): Promise<ProofRequest[]> {
  const res = await sdk.client.fetch<{ proof_requests: ProofRequest[] }>(
    "/admin/proofs",
    { method: "GET", query: { order_id: orderId } }
  )

  return res.proof_requests ?? []
}

export async function uploadProofFile(file: File): Promise<string> {
  const body = new FormData()
  body.append("file", file, file.name)

  const res = await sdk.client.fetch<{ upload: { key: string } }>(
    "/admin/proofs/upload",
    {
      method: "POST",
      body,
      headers: { "content-type": null },
    }
  )

  return res.upload.key
}

export async function uploadProofVersion(
  proofRequestId: string,
  fileKey: string
): Promise<ProofVersion> {
  const res = await sdk.client.fetch<{ proof: ProofVersion }>(
    `/admin/proofs/${proofRequestId}/versions`,
    { method: "POST", body: { file_key: fileKey } }
  )

  return res.proof
}

export async function replyToProof(
  proofRequestId: string,
  body: string
): Promise<ProofMessage> {
  const res = await sdk.client.fetch<{ message: ProofMessage }>(
    `/admin/proofs/${proofRequestId}/reply`,
    { method: "POST", body: { body } }
  )

  return res.message
}

const FRIENDLY_ERRORS: Record<string, string> = {
  FILE_REJECTED: "The file could not be uploaded. Please try again.",
  PROOF_UPLOAD_BLOCKED_ORDER_PAID:
    "This order is paid. Proofs can no longer be changed.",
  PROOF_NOT_FOUND: "That proof could not be found.",
  OUTDATED_PROOF: "A newer proof version already exists.",
  REQUEST_NOT_FOUND: "The proof request could not be found.",
}

export function errorMessage(e: unknown): string {
  const err = e as {
    message?: string
    response?: { data?: { message?: string } }
    body?: { message?: string }
  }

  const raw =
    err?.response?.data?.message ||
    err?.body?.message ||
    err?.message ||
    "Something went wrong. Please try again."

  for (const [code, msg] of Object.entries(FRIENDLY_ERRORS)) {
    if (raw.includes(code)) {
      return msg
    }
  }

  return raw
}
