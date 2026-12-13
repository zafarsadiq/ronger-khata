import ItemsTemplate from "./items"
import Summary from "./summary"
import EmptyCartMessage from "../components/empty-cart-message"
import SignInPrompt from "../components/sign-in-prompt"
import Divider from "@modules/common/components/divider"
import { HttpTypes } from "@medusajs/types"
import { isCartBlockedByProofs } from "@lib/data/custom-stickers"
import { getDictionary } from "@lib/i18n"

const CartTemplate = async ({
  cart,
  customer,
}: {
  cart: HttpTypes.StoreCart | null
  customer: HttpTypes.StoreCustomer | null
}) => {
  // Checkout stays closed while a custom sticker has no approved latest proof.
  // The backend enforces this too; this only explains it to the customer.
  const hasCustomItems = !!cart?.items?.some((i) => i.metadata?.custom)
  const proofBlocked =
    !!cart && !!customer && hasCustomItems
      ? await isCartBlockedByProofs(cart.id)
      : hasCustomItems
  const { dict } = await getDictionary()

  return (
    <div className="py-12">
      <div className="content-container" data-testid="cart-container">
        {cart?.items?.length ? (
          <div className="grid grid-cols-1 small:grid-cols-[1fr_360px] gap-x-40">
            <div className="flex flex-col bg-white py-6 gap-y-6">
              {!customer && (
                <>
                  <SignInPrompt />
                  <Divider />
                </>
              )}
              <ItemsTemplate cart={cart} />
            </div>
            <div className="relative">
              <div className="flex flex-col gap-y-8 sticky top-12">
                {cart && cart.region && (
                  <>
                    <div className="bg-white py-6">
                      <Summary
                        cart={cart}
                        proofBlocked={proofBlocked}
                        proofMessage={dict["cart.proofBlocked"]}
                        proofLink={dict["cart.reviewProofs"]}
                      />
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div>
            <EmptyCartMessage />
          </div>
        )}
      </div>
    </div>
  )
}

export default CartTemplate
