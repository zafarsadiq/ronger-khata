import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { PAYMENT_SESSION_NOT_FOUND } from "../../lib/custom-order"
import { CustomOrderPaymentSession } from "./resolve-custom-order-payment"

const ACTIVE_SESSION_STATUSES = ["pending", "requires_more", "authorized"]

// Picks the session to act on from the order's own payment collection. A
// session that belongs to another order or collection is not found.
export const selectCustomOrderPaymentSessionStep = createStep(
  "select-custom-order-payment-session",
  async (input: {
    payment_sessions: CustomOrderPaymentSession[]
    payment_session_id?: string | null
  }) => {
    const sessions = input.payment_sessions ?? []

    if (input.payment_session_id) {
      const match = sessions.find(
        (session) => session.id === input.payment_session_id
      )

      if (!match) {
        throw new MedusaError(
          MedusaError.Types.NOT_FOUND,
          PAYMENT_SESSION_NOT_FOUND
        )
      }

      return new StepResponse(match)
    }

    const active =
      sessions.find((session) =>
        ACTIVE_SESSION_STATUSES.includes(session.status)
      ) ?? sessions[sessions.length - 1]

    if (!active) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        PAYMENT_SESSION_NOT_FOUND
      )
    }

    return new StepResponse(active)
  }
)
