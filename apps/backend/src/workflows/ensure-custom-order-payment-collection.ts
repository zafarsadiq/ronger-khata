import { createOrUpdateOrderPaymentCollectionWorkflow } from "@medusajs/medusa/core-flows"
import {
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { resolveCustomOrderPaymentStep } from "./steps/resolve-custom-order-payment"

// Creates or reuses the order's payment collection for the full order total
// (items, shipping and discounts) once the order is payable.
export const ensureCustomOrderPaymentCollectionWorkflow = createWorkflow(
  "ensure-custom-order-payment-collection",
  (input: { order_id: string; customer_id: string }) => {
    const context = resolveCustomOrderPaymentStep({
      order_id: input.order_id,
      customer_id: input.customer_id,
    })

    const collections = createOrUpdateOrderPaymentCollectionWorkflow.runAsStep({
      input: transform({ input, context }, ({ input, context }) => ({
        order_id: input.order_id,
        amount: context.total as number,
      })),
    })

    const result = transform(
      { input, context, collections },
      ({ input, context, collections }) => {
        const collection = Array.isArray(collections)
          ? collections[0]
          : collections

        return {
          order_id: input.order_id,
          payment_collection_id:
            collection?.id ?? context.payment_collection_id,
          amount: collection?.amount ?? context.total,
          currency_code: collection?.currency_code ?? context.currency_code,
        }
      }
    )

    return new WorkflowResponse(result)
  }
)
