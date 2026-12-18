"use client"

import "@adyen/adyen-web/styles/adyen.css"

import type {
  AdditionalDetailsActions,
  PaymentAction,
  PaymentMethodsResponse,
  ResultCode,
  SubmitActions,
} from "@adyen/adyen-web"
import { Button } from "@modules/common/components/ui"
import { useEffect, useRef, useState } from "react"
import ErrorMessage from "../error-message"

const clientKey = process.env.NEXT_PUBLIC_ADYEN_CLIENT_KEY
const environment =
  process.env.NEXT_PUBLIC_ADYEN_ENVIRONMENT === "live" ? "live" : "test"

export type AdyenDropinResult =
  | { type: "action"; resultCode: string; action: Record<string, unknown> }
  | { type: "completed" }
  | { type: "pending" }
  | { type: "error"; message: string }

type AdyenDropinSession = {
  id: string
  provider_id: string
  data?: Record<string, unknown>
}

type AdyenDropinProps = {
  session: AdyenDropinSession | undefined
  /** Amount in minor units and uppercase currency code, passed to Adyen. */
  amount: number
  currency: string
  countryCode?: string
  /** Path on this origin Adyen returns the shopper to after a redirect. */
  returnUrlPath: string
  notReady?: boolean
  notReadyLabel?: string
  labels?: {
    clientKeyMissing?: string
    loadFailed?: string
    genericError?: string
  }
  onSubmit: (
    clientData: Record<string, unknown>
  ) => Promise<AdyenDropinResult>
  onAdditionalDetails: (
    clientData: Record<string, unknown>
  ) => Promise<AdyenDropinResult>
  "data-testid"?: string
  errorTestId?: string
}

const DEFAULT_LABELS = {
  clientKeyMissing:
    "Adyen client key is missing. Set the NEXT_PUBLIC_ADYEN_CLIENT_KEY environment variable.",
  loadFailed: "Could not load the payment methods.",
  genericError: "Could not process the payment. Please try again.",
}

// Renders Adyen's Drop-in for a payment session. Used by checkout (cart
// payment session) and by the order page (order payment session), so both keep
// the same Drop-in configuration and result handling.
const AdyenDropin = ({
  session,
  amount,
  currency,
  countryCode,
  returnUrlPath,
  notReady = false,
  notReadyLabel = "Place order",
  labels,
  onSubmit,
  onAdditionalDetails,
  "data-testid": dataTestId,
  errorTestId,
}: AdyenDropinProps) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const messages = { ...DEFAULT_LABELS, ...labels }

  useEffect(() => {
    if (!session || notReady || !clientKey || !containerRef.current) {
      return
    }

    let cancelled = false
    let unmount: (() => void) | undefined

    const handleResult = (
      result: AdyenDropinResult,
      actions: SubmitActions | AdditionalDetailsActions
    ) => {
      if (result.type === "action") {
        actions.resolve({
          resultCode: result.resultCode as ResultCode,
          action: result.action as unknown as PaymentAction,
        })
        return
      }

      if (result.type === "completed") {
        actions.resolve({ resultCode: "Authorised" as ResultCode })
        return
      }

      if (result.type === "pending") {
        actions.resolve({ resultCode: "Pending" as ResultCode })
        return
      }

      setErrorMessage(result.message)
      actions.reject()
    }

    const mount = async () => {
      const { AdyenCheckout, Dropin, Card, ApplePay, GooglePay } = await import(
        "@adyen/adyen-web"
      )

      const checkout = await AdyenCheckout({
        clientKey,
        environment,
        locale: "en-US",
        countryCode: countryCode?.toUpperCase(),
        amount: {
          value: amount,
          currency,
        },
        paymentMethodsResponse: session.data
          ?.payment_methods as PaymentMethodsResponse,
        onSubmit: async (state, _component, actions) => {
          setErrorMessage(null)
          handleResult(
            await onSubmit({
              payment_method: state.data.paymentMethod,
              browser_info: state.data.browserInfo,
              store_payment_method: state.data.storePaymentMethod,
              origin: window.location.origin,
              // Used when the shopper's bank redirects them for authentication.
              return_url: `${window.location.origin}${returnUrlPath}`,
            }),
            actions
          )
        },
        onAdditionalDetails: async (state, _component, actions) => {
          handleResult(
            await onAdditionalDetails({ details: state.data.details }),
            actions
          )
        },
        onError: (error) => {
          // Closing a wallet's payment sheet isn't an error worth showing.
          if (error.name !== "CANCEL") {
            setErrorMessage(messages.genericError)
          }
        },
      })

      if (cancelled || !containerRef.current) {
        return
      }

      const dropin = new Dropin(checkout, {
        paymentMethodComponents: [Card, ApplePay, GooglePay],
        paymentMethodsConfiguration: {
          card: {
            hasHolderName: true,
            holderNameRequired: true,
            // Saving cards needs an account holder, which only logged-in customers have.
            enableStoreDetails: !!session.data?.shopper_reference,
          },
        },
      }).mount(containerRef.current)

      unmount = () => dropin.unmount()
    }

    mount().catch(() => {
      setErrorMessage(messages.loadFailed)
    })

    return () => {
      cancelled = true
      unmount?.()
    }
    // Drop-in is mounted once per session, so the shopper's input isn't lost when the page refreshes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.id, notReady])

  if (notReady) {
    return (
      <Button disabled size="large" data-testid={dataTestId}>
        {notReadyLabel}
      </Button>
    )
  }

  return (
    <>
      <div ref={containerRef} data-testid={dataTestId} />
      <ErrorMessage
        error={clientKey ? errorMessage : messages.clientKeyMissing}
        data-testid={errorTestId ?? "adyen-payment-error-message"}
      />
    </>
  )
}

export default AdyenDropin
