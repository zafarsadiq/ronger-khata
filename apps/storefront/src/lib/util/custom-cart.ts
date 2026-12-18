type CartLike =
  | {
      items?: Array<{ metadata?: Record<string, unknown> | null } | null> | null
    }
  | null
  | undefined

/**
 * True when the cart contains at least one Custom Sticker. Such a cart is a
 * Custom Order (or a Mixed Cart) and skips payment at checkout.
 */
export function hasCustomItems(cart: CartLike): boolean {
  return !!cart?.items?.some((item) => item?.metadata?.custom)
}
