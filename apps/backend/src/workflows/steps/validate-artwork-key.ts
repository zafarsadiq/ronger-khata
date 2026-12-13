import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"

// Upload URLs are issued with a customer-scoped directory, so a key that does
// not contain it was not issued to this customer.
export const validateArtworkKeyStep = createStep(
  "validate-artwork-key",
  async (input: { artwork_key: string; customer_id: string }) => {
    if (!input.artwork_key.includes(`artwork/${input.customer_id}/`)) {
      throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "ARTWORK_NOT_OWNED")
    }

    return new StepResponse(true)
  }
)
