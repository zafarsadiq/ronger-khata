import {
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { PROVIDER_NOT_ENABLED } from "../../lib/custom-order"

// The provider ID comes from the storefront unchanged (Stripe-like, Adyen or
// manual). It must be one of the payment providers enabled in the order's
// region; core only validates provider IDs for cart payment collections.
export const validateCustomOrderPaymentProviderStep = createStep(
  "validate-custom-order-payment-provider",
  async (input: { region_id: string | null; provider_id: string }, { container }) => {
    if (!input.region_id) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        PROVIDER_NOT_ENABLED
      )
    }

    const query = container.resolve(ContainerRegistrationKeys.QUERY)
    const { data: regions } = await query.graph({
      entity: "region",
      fields: ["id", "payment_providers.id"],
      filters: { id: input.region_id },
    })
    const region = regions[0]
    const enabledProviderIds = new Set(
      ((region?.payment_providers ?? []) as Array<{ id: string }>).map(
        (provider) => provider.id
      )
    )

    if (!enabledProviderIds.has(input.provider_id)) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        PROVIDER_NOT_ENABLED
      )
    }

    return new StepResponse({
      region_id: input.region_id,
      provider_id: input.provider_id,
    })
  }
)
