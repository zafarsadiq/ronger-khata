import { sdk } from "@lib/config"
import { isAdyen } from "@lib/constants"
import { submitAdyenPayment } from "@lib/data/adyen"
import { placeOrder } from "@lib/data/cart"
import { getAuthHeaders, setCartId } from "@lib/data/cookies"
import {
  fetchOrderPaymentCollection,
  fetchOrderPaymentState,
  payCustomOrder,
  submitAdyenOrderPayment,
} from "@lib/data/order-payment"
import { HttpTypes } from "@medusajs/types"
import { unstable_rethrow } from "next/navigation"
import { NextRequest, NextResponse } from "next/server"
import { isLang } from "@lib/util/lang"
import { PAYMENT_STATUS_CAPTURED } from "@lib/util/custom-order"

export async function GET(req: NextRequest) {
  const { origin, searchParams } = req.nextUrl

  const cartId = searchParams.get("cart_id")
  const orderId = searchParams.get("order_id")
  const lang = searchParams.get("lang")
  const paymentIntent = searchParams.get("payment_intent")
  const paymentIntentClientSecret = searchParams.get(
    "payment_intent_client_secret"
  )
  const redirectStatus = searchParams.get("redirect_status")
  const redirectResult = searchParams.get("redirectResult")

  // Without a valid language the middleware picks one and prefixes it; either
  // way every redirect below stays on this origin.
  const prefix = isLang(lang) ? `/${lang}` : ""
  const rejected = () =>
    NextResponse.redirect(`${origin}${prefix}/cart?error=payment_failed`)

  // Returning from an off-site payment for an existing Custom Order. The
  // order's payment session must be verified against this order before paying,
  // and success lands on the normal order confirmation page.
  if (orderId) {
    const orderPath = `${origin}${prefix}/account/orders/details/${orderId}`
    const orderFailed = () =>
      NextResponse.redirect(`${orderPath}?payment=failed`)
    const orderPending = () =>
      NextResponse.redirect(`${orderPath}?payment=pending`)
    const orderConfirmed = () =>
      NextResponse.redirect(`${origin}${prefix}/order/${orderId}/confirmed`)

    // The order may already be paid when the shopper returns (for example a
    // webhook captured it, or the return URL was opened twice). Confirm it
    // instead of validating the return parameters against a closed session.
    const orderState = await fetchOrderPaymentState(orderId)

    if (!orderState.ok) {
      return orderFailed()
    }

    if (orderState.paid) {
      return orderConfirmed()
    }

    const collectionRes = await fetchOrderPaymentCollection(orderId)

    if (!collectionRes.ok) {
      return orderFailed()
    }

    const sessions =
      collectionRes.payment_collection.payment_sessions ?? []

    // Adyen returns the shopper here after a redirect, for example to their
    // bank's authentication page, with the result to submit to the session.
    if (redirectResult) {
      const adyenSession = sessions.find((session) =>
        isAdyen(session.provider_id)
      )

      if (!adyenSession) {
        return orderFailed()
      }

      const result = await submitAdyenOrderPayment(orderId, adyenSession.id, {
        details: { redirectResult },
      })

      if (!result.ok) {
        return orderFailed()
      }

      return result.status === PAYMENT_STATUS_CAPTURED
        ? orderConfirmed()
        : orderPending()
    }

    if (!paymentIntent || !paymentIntentClientSecret) {
      return orderFailed()
    }

    const session = sessions.find(
      (paymentSession) => paymentSession.data?.id === paymentIntent
    )

    if (
      !session ||
      session.data?.client_secret !== paymentIntentClientSecret
    ) {
      return orderFailed()
    }

    // The customer backed out or the bank declined. Return to the order page
    // so they can try again with the same or another payment method.
    if (redirectStatus === "failed") {
      return orderFailed()
    }

    const result = await payCustomOrder(orderId, session.id)

    if (!result.ok) {
      return orderFailed()
    }

    return result.paid ? orderConfirmed() : orderPending()
  }

  // Adyen returns the shopper here after a redirect, for example to their bank's
  // authentication page, with the result to submit to the payment session.
  if (cartId && redirectResult) {
    await setCartId(cartId)

    try {
      // Redirects to the order confirmation once the payment is authorized.
      await submitAdyenPayment({ details: { redirectResult } }, cartId)
    } catch (error) {
      unstable_rethrow(error)
    }

    return rejected()
  }

  if (!cartId || !paymentIntent || !paymentIntentClientSecret) {
    return rejected()
  }

  const cart = await sdk.client
    .fetch<HttpTypes.StoreCartResponse>(`/store/carts/${cartId}`, {
      method: "GET",
      query: { fields: "payment_collection.payment_sessions.data" },
      headers: { ...(await getAuthHeaders()) },
      cache: "no-store",
    })
    .then(({ cart }) => cart)
    .catch(() => null)

  const paymentSession = cart?.payment_collection?.payment_sessions?.find(
    (session) => session.data?.id === paymentIntent
  )

  if (
    !paymentSession ||
    paymentSession.data?.client_secret !== paymentIntentClientSecret
  ) {
    return rejected()
  }

  await setCartId(cartId)

  // The customer backed out or the bank declined. Stripe puts the PaymentIntent
  // back into `requires_payment_method`, so the Payment Element can mount
  // against it again — return to the payment step and let them retry.
  if (redirectStatus === "failed") {
    const params = new URLSearchParams({ step: "payment" })

    // Forward Stripe's own return parameters so the checkout step can tell how
    // the off-site authorization ended.
    for (const key of [
      "payment_intent",
      "payment_intent_client_secret",
      "redirect_status",
    ]) {
      const value = searchParams.get(key)

      if (value) {
        params.set(key, value)
      }
    }

    return NextResponse.redirect(`${origin}${prefix}/checkout?${params}`)
  }

  try {
    await placeOrder(cartId)
  } catch (error) {
    unstable_rethrow(error)

    return NextResponse.redirect(`${origin}${prefix}/cart?error=order_failed`)
  }

  // Only reached when the cart did not convert into an order.
  return NextResponse.redirect(`${origin}${prefix}/cart?error=order_failed`)
}
