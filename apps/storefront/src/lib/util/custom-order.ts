// Order-level state of a Custom Order, stored in order metadata by the backend
// (`apps/backend/src/lib/custom-order.ts`). Orders without Custom Stickers carry
// no custom state.
export const CUSTOM_ORDER_STATE_METADATA_KEY = "custom_order_state"

export type CustomOrderState = "awaiting_proof" | "awaiting_payment" | "paid"

const CUSTOM_ORDER_STATES: CustomOrderState[] = [
  "awaiting_proof",
  "awaiting_payment",
  "paid",
]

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
