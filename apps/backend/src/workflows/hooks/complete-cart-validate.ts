import { completeCartWorkflow } from "@medusajs/medusa/core-flows"
import {
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils"
import { CUSTOM_CART_REQUIRES_DEFERRED_CHECKOUT } from "../../lib/custom-order"

// Displaying the paid checkout path for a cart with a Custom Sticker would
// bypass the proof-first lifecycle. Any such cart must use the deferred
// custom-order completion flow instead.
completeCartWorkflow.hooks.validate(async ({ cart }, { container }) => {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)

  const { data } = await query.graph({
    entity: "cart",
    fields: ["id", "items.id", "items.metadata"],
    filters: { id: cart.id },
  })

  for (const item of data[0]?.items ?? []) {
    if (item?.metadata?.custom) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        CUSTOM_CART_REQUIRES_DEFERRED_CHECKOUT
      )
    }
  }
})
