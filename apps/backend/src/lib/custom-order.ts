// Order-level state of a Custom Order. It lives in order metadata so both the
// store and admin order APIs expose it without a new admin screen. Orders
// without Custom Stickers carry no custom state.
export const CUSTOM_ORDER_STATE_METADATA_KEY = "custom_order_state"
export const ORDER_CUSTOM_STATUS_CHANGED_EVENT =
  "order.custom_status_changed"

// Stable error codes translated by the storefront.
export const CUSTOM_CART_REQUIRES_DEFERRED_CHECKOUT =
  "CUSTOM_CART_REQUIRES_DEFERRED_CHECKOUT"
export const CUSTOM_CART_REQUIRED = "CUSTOM_CART_REQUIRED"
export const PROOF_REQUEST_MISSING = "PROOF_REQUEST_MISSING"
export const PROOF_UPLOAD_BLOCKED_ORDER_PAID =
  "PROOF_UPLOAD_BLOCKED_ORDER_PAID"
export const ORDER_NOT_FOUND = "ORDER_NOT_FOUND"
export const ORDER_NOT_AWAITING_PAYMENT = "ORDER_NOT_AWAITING_PAYMENT"
export const PROOFS_NOT_APPROVED = "PROOFS_NOT_APPROVED"
export const PROVIDER_NOT_ENABLED = "PROVIDER_NOT_ENABLED"
export const PAYMENT_SESSION_NOT_FOUND = "PAYMENT_SESSION_NOT_FOUND"

// Stable payment result statuses returned by the order pay workflow.
export const CUSTOM_ORDER_PAYMENT_STATUS = {
  CAPTURED: "captured",
  PENDING_AUTHORIZATION: "pending_authorization",
} as const

export type CustomOrderPaymentStatus =
  (typeof CUSTOM_ORDER_PAYMENT_STATUS)[keyof typeof CUSTOM_ORDER_PAYMENT_STATUS]

export type CustomOrderState = "awaiting_proof" | "awaiting_payment" | "paid"

export type CustomOrderPaymentRejection =
  | "ORDER_NOT_AWAITING_PAYMENT"
  | "PROOFS_NOT_APPROVED"

const CUSTOM_ORDER_STATES: CustomOrderState[] = [
  "awaiting_proof",
  "awaiting_payment",
  "paid",
]

// One predicate for "this line item is a Custom Sticker" across workflows,
// hooks, middlewares and subscribers. The add-to-cart flow always writes the
// boolean `custom: true`, so truthy non-boolean values must not diverge
// between the paid-checkout rejection and the deferred custom checkout.
export function isCustomItem(
  item:
    | {
        metadata?: Record<string, unknown> | null
      }
    | null
    | undefined
): boolean {
  return item?.metadata?.custom === true
}

// Single payload shape for ORDER_CUSTOM_STATUS_CHANGED_EVENT so subscribers do
// not need to understand differences between emitters.
export type OrderCustomStatusChangedPayload = {
  order_id: string
  customer_id: string | null
  custom_order_state: CustomOrderState
  previous_state: CustomOrderState | null
  proof_id: string | null
  proof_request_id: string | null
}

export function buildOrderCustomStatusChangedPayload(input: {
  order_id: string
  customer_id?: string | null
  custom_order_state: CustomOrderState
  previous_state?: CustomOrderState | null
  proof_id?: string | null
  proof_request_id?: string | null
}): OrderCustomStatusChangedPayload {
  return {
    order_id: input.order_id,
    customer_id: input.customer_id ?? null,
    custom_order_state: input.custom_order_state,
    previous_state: input.previous_state ?? null,
    proof_id: input.proof_id ?? null,
    proof_request_id: input.proof_request_id ?? null,
  }
}

// Initial state at placement: an order is payable only when every custom
// item's latest proof is already approved.
export function resolveCustomOrderState(
  latestProofStatuses: Array<string | null | undefined>
): CustomOrderState {
  if (
    latestProofStatuses.length > 0 &&
    latestProofStatuses.every((status) => status === "approved")
  ) {
    return "awaiting_payment"
  }

  return "awaiting_proof"
}

export function readCustomOrderState(
  metadata: Record<string, unknown> | null | undefined
): CustomOrderState | undefined {
  if (!metadata || typeof metadata !== "object") {
    return undefined
  }

  const state = metadata[CUSTOM_ORDER_STATE_METADATA_KEY]

  return typeof state === "string" &&
    CUSTOM_ORDER_STATES.includes(state as CustomOrderState)
    ? (state as CustomOrderState)
    : undefined
}

// A Proof Approval only moves an order that is still waiting for its last
// outstanding proof. Orders already awaiting payment or paid stay untouched.
export function shouldEnterAwaitingPayment(input: {
  currentState: CustomOrderState | undefined
  latestProofStatuses: Array<string | null | undefined>
}): boolean {
  return (
    input.currentState === "awaiting_proof" &&
    resolveCustomOrderState(input.latestProofStatuses) === "awaiting_payment"
  )
}

// How a new Proof version affects a linked order: a paid order is final, an
// awaitable order goes back to awaiting_proof, everything else is unchanged.
export type ProofRevisionOrderEffect =
  | "reject"
  | "revert_to_awaiting_proof"
  | "unchanged"

export function proofRevisionOrderEffect(
  currentState: CustomOrderState | undefined
): ProofRevisionOrderEffect {
  if (currentState === "paid") {
    return "reject"
  }

  if (currentState === "awaiting_payment") {
    return "revert_to_awaiting_proof"
  }

  return "unchanged"
}

// Payment is only allowed on an existing Custom Order whose every custom item
// has an approved latest proof. A Custom Order whose proofs are not approved is
// rejected with PROOFS_NOT_APPROVED even while it is still in Awaiting Proof;
// non-custom or already-paid orders are not awaiting payment.
export function customOrderPaymentRejection(input: {
  state: CustomOrderState | undefined
  hasCustomItems: boolean
  allProofsApproved: boolean
}): CustomOrderPaymentRejection | null {
  if (input.hasCustomItems && !input.allProofsApproved) {
    return "PROOFS_NOT_APPROVED"
  }

  if (input.state !== "awaiting_payment") {
    return "ORDER_NOT_AWAITING_PAYMENT"
  }

  return null
}

// Only an order still in Awaiting Payment transitions to paid on capture. An
// order already paid (or without custom state) is left untouched.
export function shouldMarkCustomOrderPaid(
  currentState: CustomOrderState | undefined
): boolean {
  return currentState === "awaiting_payment"
}

// A provider can capture at authorization time instead of waiting for an
// explicit capture. Both a capture row and a captured timestamp mean the money
// was already taken and the order must not stay in Awaiting Payment.
export function isCapturedPayment(
  payment:
    | {
        captured_at?: string | Date | null
        captures?: Array<{ id?: string }> | null
      }
    | null
    | undefined
): boolean {
  if (!payment) {
    return false
  }

  if (payment.captured_at) {
    return true
  }

  return (payment.captures?.length ?? 0) > 0
}
