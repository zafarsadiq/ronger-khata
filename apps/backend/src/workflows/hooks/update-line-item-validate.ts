import { updateLineItemInCartWorkflow } from "@medusajs/medusa/core-flows"
import {
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils"
import { isCustomItem } from "../../lib/custom-order"

// The approved price and proof belong to one exact configuration, so quantity and
// other changes to a custom item are refused. Remove it and submit a new one.
updateLineItemInCartWorkflow.hooks.validate(async ({ input }, { container }) => {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "cart",
    fields: ["id", "items.id", "items.metadata"],
    filters: { id: input.cart_id },
  })

  const item = data[0]?.items?.find(
    (i: { id?: string } | null | undefined) => i?.id === input.item_id
  )

  if (isCustomItem(item)) {
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      "CUSTOM_ITEM_NOT_EDITABLE"
    )
  }
})
