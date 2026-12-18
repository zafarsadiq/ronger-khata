import { createOrUpdateOrderPaymentCollectionWorkflow } from "@medusajs/medusa/core-flows"
import { transform } from "@medusajs/framework/workflows-sdk"

type OrderPaymentCollectionContext = {
  total: unknown
  payment_collection_id?: string | null
}

// Shared workflow composition for creating or reusing an order's payment
// collection for its full total, plus the collection unwrapping used by the
// ensure and create-session payment workflows.
export function ensureOrderPaymentCollection(input: {
  order_id: string
  context: OrderPaymentCollectionContext
}) {
  const collections = createOrUpdateOrderPaymentCollectionWorkflow.runAsStep({
    input: transform({ input }, ({ input }) => ({
      order_id: input.order_id,
      amount: input.context.total as number,
    })),
  })
  const collection = transform(
    { collections },
    ({ collections }: { collections: unknown }) =>
      Array.isArray(collections) ? collections[0] : collections
  )

  return { collection }
}
