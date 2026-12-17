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

export type CustomOrderState = "awaiting_proof" | "awaiting_payment" | "paid"

const CUSTOM_ORDER_STATES: CustomOrderState[] = [
  "awaiting_proof",
  "awaiting_payment",
  "paid",
]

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
