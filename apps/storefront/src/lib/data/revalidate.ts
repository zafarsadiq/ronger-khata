"use server"

import { revalidatePath, revalidateTag } from "next/cache"
import { getCacheTag } from "./cookies"

const ORDER_VIEW_PATHS = [
  "/[lang]/account/orders",
  "/[lang]/account/orders/details/[id]",
  "/[lang]/order/[id]/confirmed",
]

/**
 * Clears the account order pages, the confirmation page and cached order
 * fetches after proof or payment actions change the custom order state.
 * Extra views (such as the proofs page) can be cleared alongside them.
 */
export async function revalidateOrderViews(extraPaths: string[] = []) {
  for (const path of [...ORDER_VIEW_PATHS, ...extraPaths]) {
    revalidatePath(path, "page")
  }

  const orderCacheTag = await getCacheTag("orders")
  if (orderCacheTag) {
    revalidateTag(orderCacheTag, { expire: 0 })
  }
}
