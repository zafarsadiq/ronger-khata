import {
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"

// A custom item may only go into a cart that is anonymous or the customer's own.
export const assertCartAccessStep = createStep(
  "assert-cart-access",
  async (input: { cart_id: string; customer_id: string }, { container }) => {
    const query = container.resolve(ContainerRegistrationKeys.QUERY)
    const { data } = await query.graph({
      entity: "cart",
      fields: ["id", "customer_id"],
      filters: { id: input.cart_id },
    })
    const cart = data[0]

    if (!cart) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, "CART_NOT_FOUND")
    }

    if (cart.customer_id && cart.customer_id !== input.customer_id) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, "CART_NOT_FOUND")
    }

    return new StepResponse(true)
  }
)
