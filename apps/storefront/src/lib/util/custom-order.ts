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

export const PAYMENT_STATUS_CAPTURED = "captured"
export const PAYMENT_STATUS_PENDING = "pending"
export const PAYMENT_STATUS_PENDING_AUTHORIZATION = "pending_authorization"

type ItemLike =
  | {
      metadata?: Record<string, unknown> | null
    }
  | null
  | undefined

type CartLike =
  | {
      items?: ItemLike[] | null
    }
  | null
  | undefined

// Matches the backend predicate: the add-to-cart flow writes boolean
// `metadata.custom = true` on every Custom Sticker line item.
export function isCustomItem(item: ItemLike): boolean {
  return item?.metadata?.custom === true
}

/**
 * True when the cart contains at least one Custom Sticker. Such a cart is a
 * Custom Order (or a Mixed Cart) and skips payment at checkout.
 */
export function hasCustomItems(cart: CartLike): boolean {
  return !!cart?.items?.some(isCustomItem)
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
