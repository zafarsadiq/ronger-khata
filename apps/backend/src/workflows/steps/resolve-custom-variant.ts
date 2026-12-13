import {
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"

// A custom sticker product is a normal Medusa product with
// `metadata.custom_sticker` set. Its categories select the pricing override.
export const resolveCustomVariantStep = createStep(
  "resolve-custom-variant",
  async (input: { variant_id: string }, { container }) => {
    const query = container.resolve(ContainerRegistrationKeys.QUERY)
    const { data } = await query.graph({
      entity: "variant",
      fields: ["id", "product.title", "product.metadata", "product.categories.id"],
      filters: { id: input.variant_id },
    })
    const product = data[0]?.product
    const flag = product?.metadata?.custom_sticker

    if (!product || !(flag === true || flag === "true")) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "NOT_A_CUSTOM_PRODUCT"
      )
    }

    return new StepResponse({
      product_title: product.title as string,
      category_ids: (product.categories ?? [])
        .map((c: { id: string } | null) => c?.id)
        .filter((id: string | undefined): id is string => !!id),
    })
  }
)
