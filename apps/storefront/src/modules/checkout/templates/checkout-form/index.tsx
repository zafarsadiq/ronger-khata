import { listDistricts } from "@lib/data/districts"
import { listCartShippingMethods } from "@lib/data/fulfillment"
import { listCartPaymentMethods } from "@lib/data/payment"
import { getDictionary } from "@lib/i18n"
import { hasCustomItems } from "@lib/util/custom-order"
import { HttpTypes } from "@medusajs/types"
import Addresses from "@modules/checkout/components/addresses"
import Payment from "@modules/checkout/components/payment"
import Review from "@modules/checkout/components/review"
import Shipping from "@modules/checkout/components/shipping"

export default async function CheckoutForm({
  cart,
  customer,
}: {
  cart: HttpTypes.StoreCart | null
  customer: HttpTypes.StoreCustomer | null
}) {
  if (!cart) {
    return null
  }

  const hasCustom = hasCustomItems(cart)
  const shippingMethods = await listCartShippingMethods(cart.id)
  const districts = await listDistricts()

  if (!shippingMethods) {
    return null
  }

  // Carts with a Custom Sticker skip payment at checkout; ready-made-only carts
  // keep the paid checkout unchanged.
  const paymentMethods = hasCustom
    ? null
    : await listCartPaymentMethods(cart.region?.id ?? "")

  if (!hasCustom && !paymentMethods) {
    return null
  }

  const { dict } = await getDictionary()

  return (
    <div className="w-full grid grid-cols-1 gap-y-8">
      <Addresses
        cart={cart}
        customer={customer}
        districts={districts}
        isCustomOrder={hasCustom}
        placeOrderLabel={dict["checkout.placeOrder"]}
      />

      {!hasCustom && (
        <>
          <Shipping
            cart={cart}
            availableShippingMethods={shippingMethods}
            nextStep="payment"
            continueLabel={dict["checkout.continueToPayment"]}
          />

          {paymentMethods && (
            <Payment cart={cart} availablePaymentMethods={paymentMethods} />
          )}

          <Review cart={cart} dict={dict} />
        </>
      )}
    </div>
  )
}
