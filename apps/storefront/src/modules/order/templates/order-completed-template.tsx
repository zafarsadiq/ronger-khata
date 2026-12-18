import { Heading } from "@modules/common/components/ui"
import { cookies as nextCookies } from "next/headers"

import { AppLocale, Dictionary } from "@lib/i18n"
import { readCustomOrderState } from "@lib/util/custom-order"
import CartTotals from "@modules/common/components/cart-totals"
import Help from "@modules/order/components/help"
import Items from "@modules/order/components/items"
import OnboardingCta from "@modules/order/components/onboarding-cta"
import OrderDetails from "@modules/order/components/order-details"
import ShippingDetails from "@modules/order/components/shipping-details"
import PaymentDetails from "@modules/order/components/payment-details"
import { HttpTypes } from "@medusajs/types"

type OrderCompletedTemplateProps = {
  order: HttpTypes.StoreOrder
  dict: Dictionary
  locale: AppLocale
}

export default async function OrderCompletedTemplate({
  order,
  dict,
  locale,
}: OrderCompletedTemplateProps) {
  const cookies = await nextCookies()

  const isOnboarding = cookies.get("_medusa_onboarding")?.value === "true"
  const customState = readCustomOrderState(order.metadata)

  return (
    <div className="py-6 min-h-[calc(100vh-64px)]">
      <div className="content-container flex flex-col justify-center items-center gap-y-10 max-w-4xl h-full w-full">
        {isOnboarding && <OnboardingCta orderId={order.id} />}
        <div
          className="flex flex-col gap-4 max-w-4xl h-full bg-white w-full py-10"
          data-testid="order-complete-container"
        >
          <Heading
            level="h1"
            className="flex flex-col gap-y-3 text-ui-fg-base text-3xl mb-4"
          >
            <span>{dict["order.thankYou"]}</span>
            <span>
              {customState ? dict["order.customPlaced"] : dict["order.placed"]}
            </span>
          </Heading>
          {customState && (
            <div
              className="rounded-large bg-[var(--rk-paper)] p-4 leading-relaxed"
              data-testid="custom-order-status"
            >
              <p className="font-semibold">
                {dict["order.customStatus"]}:{" "}
                <span data-testid="custom-order-state">
                  {dict[`status.${customState}` as keyof Dictionary]}
                </span>
              </p>
              {customState === "awaiting_proof" && (
                <p className="mt-1 text-ui-fg-subtle">
                  {dict["order.awaitingProofHelp"]}
                </p>
              )}
              {customState === "awaiting_payment" && (
                <p className="mt-1 text-ui-fg-subtle">
                  {dict["order.awaitingPaymentHelp"]}
                </p>
              )}
            </div>
          )}
          <OrderDetails order={order} />
          <Heading level="h2" className="flex flex-row text-3xl-regular">
            Summary
          </Heading>
          <Items order={order} dict={dict} locale={locale} />
          <CartTotals totals={order} />
          <ShippingDetails order={order} />
          <PaymentDetails order={order} />
          <Help />
        </div>
      </div>
    </div>
  )
}
