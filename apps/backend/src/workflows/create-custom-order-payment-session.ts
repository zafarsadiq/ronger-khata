import {
  createOrUpdateOrderPaymentCollectionWorkflow,
  createPaymentSessionsWorkflow,
} from "@medusajs/medusa/core-flows"
import {
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { resolveCustomOrderPaymentStep } from "./steps/resolve-custom-order-payment"
import { validateCustomOrderPaymentProviderStep } from "./steps/validate-custom-order-payment-provider"

// Ensures the order payment collection covers the full total and starts a
// payment session with the region provider chosen by the customer. The
// provider ID and session data pass through unchanged so Stripe-like, Adyen
// and manual providers keep their existing handling.
export const createCustomOrderPaymentSessionWorkflow = createWorkflow(
  "create-custom-order-payment-session",
  (input: {
    order_id: string
    customer_id: string
    provider_id: string
    data?: Record<string, unknown>
  }) => {
    const context = resolveCustomOrderPaymentStep({
      order_id: input.order_id,
      customer_id: input.customer_id,
    })

    validateCustomOrderPaymentProviderStep(
      transform({ context, input }, ({ context, input }) => ({
        region_id: context.region_id,
        provider_id: input.provider_id,
      }))
    )

    const collections = createOrUpdateOrderPaymentCollectionWorkflow.runAsStep({
      input: transform({ input, context }, ({ input, context }) => ({
        order_id: input.order_id,
        amount: context.total as number,
      })),
    })
    const collection = transform(
      { collections },
      ({ collections }) =>
        Array.isArray(collections) ? collections[0] : collections
    )

    const session = createPaymentSessionsWorkflow.runAsStep({
      input: transform(
        { input, context, collection },
        ({ input, context, collection }) => ({
          payment_collection_id: collection.id,
          provider_id: input.provider_id,
          customer_id: context.customer_id ?? input.customer_id,
          data: input.data ?? {},
        })
      ),
    })

    const result = transform(
      { input, context, collection, session },
      ({ input, context, collection, session }) => ({
        order_id: input.order_id,
        payment_collection_id:
          collection?.id ?? context.payment_collection_id,
        payment_session_id: session?.id ?? null,
        provider_id: session?.provider_id ?? input.provider_id,
        amount: collection?.amount ?? context.total,
        currency_code: collection?.currency_code ?? context.currency_code,
      })
    )

    return new WorkflowResponse(result)
  }
)
