import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { Modules } from "@medusajs/framework/utils"

type Input = {
  computedActions: Array<{ amount: unknown; code: unknown }>
  registrationContext: {
    customer_id: string | null
    customer_email: string | null
  }
}

// Mirrors the standard complete-cart promotion usage registration.
export const registerCustomOrderPromotionUsageStep = createStep(
  "register-custom-order-promotion-usage",
  async (input: Input, { container }) => {
    if (!input.computedActions.length) {
      return new StepResponse(null)
    }

    const promotionModule = container.resolve(Modules.PROMOTION)
    await promotionModule.registerUsage(
      input.computedActions as any,
      input.registrationContext
    )

    return new StepResponse(null, input)
  },
  async (revertData, { container }) => {
    if (!revertData?.computedActions.length) {
      return
    }

    const promotionModule = container.resolve(Modules.PROMOTION)
    await promotionModule.revertUsage(
      revertData.computedActions as any,
      revertData.registrationContext
    )
  }
)
