"use client"

import { XMark } from "@medusajs/icons"
import { HttpTypes } from "@medusajs/types"
import { ProofRequest } from "@lib/data/proofs"
import { AppLocale, Dictionary } from "@lib/i18n"
import {
  PAYMENT_STATUS_CAPTURED,
  readCustomOrderState,
} from "@lib/util/custom-order"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import Help from "@modules/order/components/help"
import Items from "@modules/order/components/items"
import OrderDetails from "@modules/order/components/order-details"
import OrderPayment from "@modules/order/components/order-payment"
import OrderSummary from "@modules/order/components/order-summary"
import ShippingDetails from "@modules/order/components/shipping-details"
import React from "react"

type OrderDetailsTemplateProps = {
  order: HttpTypes.StoreOrder
  dict: Dictionary
  locale: AppLocale
  proofs: ProofRequest[]
  /** Region payment providers, loaded only while the order awaits payment. */
  paymentProviders?: { id: string }[]
  paymentFailed?: boolean
  paymentPending?: boolean
}

const OrderDetailsTemplate: React.FC<OrderDetailsTemplateProps> = ({
  order,
  dict,
  locale,
  proofs,
  paymentProviders = [],
  paymentFailed = false,
  paymentPending = false,
}) => {
  const customState = readCustomOrderState(order.metadata)
  // Proof and Feedback become read-only once the custom order is paid.
  const readOnly =
    customState === "paid" || order.payment_status === PAYMENT_STATUS_CAPTURED
  // Payment is only offered while the order is in Awaiting Payment; the
  // section disappears once the order is paid and never shows in Awaiting Proof.
  const showPayment = customState === "awaiting_payment"

  return (
    <div className="flex flex-col justify-center gap-y-4">
      <div className="flex gap-2 justify-between items-center">
        <h1 className="text-2xl-semi">Order details</h1>
        <LocalizedClientLink
          href="/account/orders"
          className="flex gap-2 items-center text-ui-fg-subtle hover:text-ui-fg-base"
          data-testid="back-to-overview-button"
        >
          <XMark /> Back to overview
        </LocalizedClientLink>
      </div>
      <div
        className="flex flex-col gap-4 h-full bg-white w-full"
        data-testid="order-details-container"
      >
        <OrderDetails order={order} showStatus dict={dict} />
        <Items
          order={order}
          dict={dict}
          locale={locale}
          proofs={proofs}
          readOnly={readOnly}
        />
        <ShippingDetails order={order} />
        {showPayment && (
          <OrderPayment
            order={order}
            dict={dict}
            locale={locale}
            paymentProviders={paymentProviders}
            paymentFailed={paymentFailed}
            paymentPending={paymentPending}
          />
        )}
        <OrderSummary order={order} />
        <Help />
      </div>
    </div>
  )
}

export default OrderDetailsTemplate
