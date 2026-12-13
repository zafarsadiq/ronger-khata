import {
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"

// A custom sticker product is a normal Medusa product whose metadata holds
// `custom_type` (for example "die-cut"), which selects the pricing tiers.
export const resolveCustomVariantStep = createStep(
  "resolve-custom-variant",
  async (input: { variant_id: string }, { container }) => {
    const query = container.resolve(ContainerRegistrationKeys.QUERY)
    const { data } = await query.graph({
      entity: "variant",
      fields: ["id", "product.id", "product.title", "product.metadata"],
      filters: { id: input.variant_id },
    })

    const customType = data[0]?.product?.metadata?.custom_type

    if (typeof customType !== "string" || !customType) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "NOT_A_CUSTOM_PRODUCT"
      )
    }

    return new StepResponse({ product_type: customType })
  }
)
