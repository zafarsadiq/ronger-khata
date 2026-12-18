"use client"

import { RadioGroup } from "@headlessui/react"
import { isAdyen, isManual, isStripeLike } from "@lib/constants"
import {
  createOrderPaymentSession,
  OrderPaymentCollection,
  OrderPaymentSession,
  payCustomOrder,
  submitAdyenOrderPayment,
} from "@lib/data/order-payment"
import { AppLocale, Dictionary, errorText, format, intlLocale } from "@lib/i18n"
import {
  PAYMENT_STATUS_CAPTURED,
  PAYMENT_STATUS_PENDING,
} from "@lib/util/custom-order"
import { convertToLocale } from "@lib/util/money"
import { HttpTypes } from "@medusajs/types"
import ErrorMessage from "@modules/checkout/components/error-message"
import AdyenDropin, {
  AdyenDropinResult,
} from "@modules/checkout/components/payment-button/adyen-dropin"
import PaymentContainer, {
  StripePaymentContainer,
} from "@modules/checkout/components/payment-container"
import PaymentWrapper from "@modules/checkout/components/payment-wrapper"
import { Button, clx } from "@modules/common/components/ui"
import { useElements, useStripe } from "@stripe/react-stripe-js"
import { useParams, useRouter } from "next/navigation"
import { useState } from "react"

type OrderPaymentProps = {
  order: HttpTypes.StoreOrder
  dict: Dictionary
  locale: AppLocale
  paymentProviders: { id: string }[]
  /** Set when an off-site payment returned to the order page without paying. */
  paymentFailed?: boolean
  /** Set when an off-site payment is still awaiting confirmation. */
  paymentPending?: boolean
}

/**
 * Pays an existing Custom Order in Awaiting Payment. It reuses the checkout
 * payment provider components and the region's enabled providers, and pays the
 * full order total through the order payment APIs.
 */
const OrderPayment = ({
  order,
  dict,
  locale,
  paymentProviders,
  paymentFailed = false,
  paymentPending = false,
}: OrderPaymentProps) => {
  const router = useRouter()
  const { lang } = useParams()
  const langParam = Array.isArray(lang) ? lang[0] : lang

  const [selectedProvider, setSelectedProvider] = useState("")
  const [collection, setCollection] = useState<OrderPaymentCollection | null>(
    null
  )
  const [loadingProvider, setLoadingProvider] = useState<string | null>(null)
  const [paymentComplete, setPaymentComplete] = useState(false)
  const [pending, setPending] = useState(paymentPending)
  const [error, setError] = useState<string | null>(
    paymentFailed ? dict["order.paymentFailed"] : null
  )

  const amountLabel = convertToLocale({
    amount: order.total ?? 0,
    currency_code: order.currency_code,
    locale: intlLocale(locale),
  })

  const selectedSession = collection?.payment_sessions?.find(
    (session) =>
      session.provider_id === selectedProvider && session.status === "pending"
  )

  const isLoadingSelection = loadingProvider !== null

  const handleSelectProvider = async (providerId: string) => {
    setSelectedProvider(providerId)
    setError(null)
    setPaymentComplete(false)
    setPending(false)

    if (!providerId) {
      return
    }

    if (
      collection?.payment_sessions?.some(
        (session) =>
          session.provider_id === providerId && session.status === "pending"
      )
    ) {
      return
    }

    setLoadingProvider(providerId)

    const res = await createOrderPaymentSession(order.id, providerId)

    setLoadingProvider(null)

    if (!res.ok) {
      setError(errorText(dict, res.code))
      return
    }

    setCollection(res.payment_collection)
  }

  const goToConfirmation = () => {
    router.push(`/${langParam}/order/${order.id}/confirmed`)
    router.refresh()
  }

  const markPending = () => {
    setPending(true)
    router.refresh()
  }

  const payLabel = format(dict["order.payAmount"], { amount: amountLabel })

  return (
    <section
      className="rounded-large border border-ui-border-base p-5"
      data-testid="order-payment-section"
    >
      <h2 className="text-xl-semi">{dict["order.paymentSection"]}</h2>
      <p className="mt-1 leading-relaxed [overflow-wrap:anywhere]">
        {dict["order.paymentDue"]}:{" "}
        <strong data-testid="order-payment-total">{amountLabel}</strong>
      </p>
      <p className="mt-1 text-small-regular text-ui-fg-subtle leading-relaxed">
        {dict["order.paymentTotalNote"]}
      </p>

      <div className="mt-4">
        {paymentProviders.length === 0 ? (
          <p className="text-ui-fg-subtle" data-testid="order-payment-no-methods">
            {dict["order.paymentNoMethods"]}
          </p>
        ) : (
          <PaymentWrapper
            paymentCollection={
              collection
                ? {
                    payment_sessions: selectedSession ? [selectedSession] : [],
                  }
                : null
            }
          >
            <RadioGroup
              value={selectedProvider}
              onChange={(value: string) => handleSelectProvider(value)}
            >
              {paymentProviders.map((provider) => (
                <div key={provider.id}>
                  {isStripeLike(provider.id) ? (
                    <StripePaymentContainer
                      paymentProviderId={provider.id}
                      selectedPaymentOptionId={selectedProvider}
                      disabled={isLoadingSelection}
                      setError={setError}
                      setPaymentComplete={setPaymentComplete}
                    />
                  ) : (
                    <PaymentContainer
                      paymentProviderId={provider.id}
                      selectedPaymentOptionId={selectedProvider}
                      disabled={isLoadingSelection}
                    />
                  )}
                </div>
              ))}
            </RadioGroup>

            {isLoadingSelection && (
              <p
                className="mt-2 text-small-regular text-ui-fg-subtle"
                data-testid="order-payment-loading"
              >
                {dict["order.paymentLoading"]}
              </p>
            )}

            {pending && (
              <p
                className="mt-3 rounded-base bg-[var(--rk-paper)] p-3 leading-relaxed [overflow-wrap:anywhere]"
                data-testid="order-payment-pending"
              >
                {dict["order.paymentPending"]}
              </p>
            )}

            {selectedSession && (
              <div className="mt-4">
                {isStripeLike(selectedProvider) && (
                  <OrderStripeButton
                    order={order}
                    dict={dict}
                    session={selectedSession}
                    paymentComplete={paymentComplete}
                    returnUrlPath={`/api/payment-return?order_id=${order.id}&lang=${langParam}`}
                    setError={setError}
                    onPaid={goToConfirmation}
                    onPending={markPending}
                    payLabel={payLabel}
                  />
                )}

                {isAdyen(selectedProvider) && (
                  <OrderAdyenPayment
                    order={order}
                    dict={dict}
                    session={selectedSession}
                    returnUrlPath={`/api/payment-return?order_id=${order.id}&lang=${langParam}`}
                    onPaid={goToConfirmation}
                    onPending={markPending}
                  />
                )}

                {isManual(selectedProvider) && (
                  <OrderManualButton
                    order={order}
                    dict={dict}
                    session={selectedSession}
                    setError={setError}
                    onPaid={goToConfirmation}
                    onPending={markPending}
                    payLabel={payLabel}
                  />
                )}
              </div>
            )}

            <ErrorMessage
              error={error}
              data-testid="order-payment-error-message"
            />
          </PaymentWrapper>
        )}
      </div>
    </section>
  )
}

function handleOrderPaymentResult(
  res: Awaited<ReturnType<typeof payCustomOrder>>,
  {
    dict,
    setError,
    onPaid,
    onPending,
  }: {
    dict: Dictionary
    setError: (error: string | null) => void
    onPaid: () => void
    onPending: () => void
  }
) {
  if (!res.ok) {
    setError(errorText(dict, res.code))
    return
  }

  if (res.paid) {
    onPaid()
    return
  }

  onPending()
}

type OrderPaymentActionProps = {
  order: HttpTypes.StoreOrder
  dict: Dictionary
  session: OrderPaymentSession
  setError: (error: string | null) => void
  onPaid: () => void
  onPending: () => void
  payLabel: string
}

const OrderStripeButton = ({
  order,
  dict,
  session,
  paymentComplete,
  returnUrlPath,
  setError,
  onPaid,
  onPending,
  payLabel,
}: OrderPaymentActionProps & {
  paymentComplete: boolean
  returnUrlPath: string
}) => {
  const [submitting, setSubmitting] = useState(false)
  const stripe = useStripe()
  const elements = useElements()

  const completePayment = async () => {
    const res = await payCustomOrder(order.id, session.id)

    setSubmitting(false)
    handleOrderPaymentResult(res, { dict, setError, onPaid, onPending })
  }

  const handlePayment = async () => {
    if (!stripe || !elements) {
      return
    }

    setSubmitting(true)
    setError(null)

    const address = order.billing_address
    const name = [address?.first_name, address?.last_name]
      .filter(Boolean)
      .join(" ")

    await stripe
      .confirmPayment({
        elements,
        confirmParams: {
          return_url: `${window.location.origin}${returnUrlPath}`,
          payment_method_data: {
            billing_details: {
              name: name || undefined,
              address: {
                city: address?.city ?? undefined,
                country: address?.country_code ?? undefined,
                line1: address?.address_1 ?? undefined,
                line2: address?.address_2 ?? undefined,
                postal_code: address?.postal_code ?? undefined,
                state: address?.province ?? undefined,
              },
              email: order.email ?? undefined,
              phone: address?.phone ?? undefined,
            },
          },
        },
        // Only leave the site when the selected method actually requires it, so
        // card payments still complete inline.
        redirect: "if_required",
      })
      .then(({ error, paymentIntent }) => {
        if (error) {
          const pi = error.payment_intent

          if (
            (pi && pi.status === "requires_capture") ||
            (pi && pi.status === "succeeded")
          ) {
            completePayment()
            return
          }

          setSubmitting(false)
          setError(dict["order.paymentFailed"])
          return
        }

        if (
          paymentIntent &&
          (paymentIntent.status === "requires_capture" ||
            paymentIntent.status === "succeeded")
        ) {
          completePayment()
          return
        }

        setSubmitting(false)
      })
      .catch(() => {
        setSubmitting(false)
        setError(dict["order.paymentFailed"])
      })
  }

  return (
    <Button
      size="large"
      className="w-full small:w-auto"
      onClick={handlePayment}
      disabled={!stripe || !elements || !paymentComplete || submitting}
      isLoading={submitting}
      data-testid="order-pay-button"
    >
      {payLabel}
    </Button>
  )
}

const OrderManualButton = ({
  order,
  dict,
  session,
  setError,
  onPaid,
  onPending,
  payLabel,
}: OrderPaymentActionProps) => {
  const [submitting, setSubmitting] = useState(false)

  const handlePayment = async () => {
    setSubmitting(true)
    setError(null)

    const res = await payCustomOrder(order.id, session.id)

    setSubmitting(false)
    handleOrderPaymentResult(res, { dict, setError, onPaid, onPending })
  }

  return (
    <Button
      size="large"
      className="w-full small:w-auto"
      onClick={handlePayment}
      isLoading={submitting}
      disabled={submitting}
      data-testid="order-pay-button"
    >
      {payLabel}
    </Button>
  )
}

const OrderAdyenPayment = ({
  order,
  dict,
  session,
  returnUrlPath,
  onPaid,
  onPending,
}: {
  order: HttpTypes.StoreOrder
  dict: Dictionary
  session: OrderPaymentSession
  returnUrlPath: string
  onPaid: () => void
  onPending: () => void
}) => {
  const submit = async (
    clientData: Record<string, unknown>
  ): Promise<AdyenDropinResult> => {
    const res = await submitAdyenOrderPayment(order.id, session.id, clientData)

    if (!res.ok) {
      return { type: "error", message: errorText(dict, res.code) }
    }

    if (res.status === "action") {
      return {
        type: "action",
        resultCode: res.resultCode,
        action: res.action,
      }
    }

    if (res.status === PAYMENT_STATUS_CAPTURED) {
      onPaid()
      return { type: "completed" }
    }

    onPending()
    return { type: PAYMENT_STATUS_PENDING }
  }

  return (
    <div className={clx("min-h-12")}>
      <AdyenDropin
        session={session}
        amount={Number(session.data?.amount ?? 0)}
        currency={String(session.data?.currency ?? order.currency_code)}
        countryCode={order.billing_address?.country_code ?? undefined}
        returnUrlPath={returnUrlPath}
        notReadyLabel={dict["checkout.placeOrder"]}
        labels={{
          clientKeyMissing: dict["payment.adyenClientKeyMissing"],
          loadFailed: dict["payment.adyenLoadFailed"],
          genericError: dict["payment.adyenGenericError"],
        }}
        onSubmit={submit}
        onAdditionalDetails={submit}
        data-testid="order-pay-button"
        errorTestId="order-payment-error-message"
      />
    </div>
  )
}

export default OrderPayment
