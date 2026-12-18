"use client"

import { isAdyen } from "@lib/constants"
import { submitAdyenPayment } from "@lib/data/adyen"
import { HttpTypes } from "@medusajs/types"
import { useParams } from "next/navigation"
import AdyenDropin, { AdyenDropinResult } from "./adyen-dropin"

type AdyenPaymentButtonProps = {
  cart: HttpTypes.StoreCart
  notReady: boolean
  "data-testid"?: string
}

// Renders Adyen's Drop-in, whose pay button places the order. The session's data holds the
// payment methods Drop-in offers, which are cards, Apple Pay, and Google Pay.
const AdyenPaymentButton = ({
  cart,
  notReady,
  "data-testid": dataTestId,
}: AdyenPaymentButtonProps) => {
  const { lang } = useParams()

  const session = cart.payment_collection?.payment_sessions?.find((s) =>
    isAdyen(s.provider_id)
  )

  const submit = async (
    clientData: Record<string, unknown>
  ): Promise<AdyenDropinResult> => {
    const result = await submitAdyenPayment(clientData)

    if ("action" in result) {
      return {
        type: "action",
        resultCode: result.resultCode,
        action: result.action,
      }
    }

    return { type: "error", message: result.error }
  }

  return (
    <AdyenDropin
      session={session}
      amount={Number(session?.data?.amount ?? 0)}
      currency={String(session?.data?.currency ?? "")}
      countryCode={cart.billing_address?.country_code ?? undefined}
      returnUrlPath={`/api/payment-return?cart_id=${cart.id}&lang=${lang}`}
      notReady={notReady}
      notReadyLabel="Place order"
      labels={{
        clientKeyMissing:
          "Adyen client key is missing. Set the NEXT_PUBLIC_ADYEN_CLIENT_KEY environment variable.",
        loadFailed: "Could not load the payment methods.",
        genericError: "Could not process the payment. Please try again.",
      }}
      onSubmit={submit}
      onAdditionalDetails={submit}
      data-testid={dataTestId}
      errorTestId="adyen-payment-error-message"
    />
  )
}

export default AdyenPaymentButton
