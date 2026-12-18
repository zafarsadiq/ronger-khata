"use client"

import { placeCustomOrder } from "@lib/data/cart"
import { Dictionary, errorText } from "@lib/i18n"
import { HttpTypes } from "@medusajs/types"
import { Button } from "@modules/common/components/ui"
import { useState } from "react"
import ErrorMessage from "../error-message"

type CustomOrderButtonProps = {
  cart: HttpTypes.StoreCart
  dict: Dictionary
  "data-testid"?: string
}

// Places a cart containing a Custom Sticker without a payment collection via
// the deferred custom-order completion flow.
const CustomOrderButton: React.FC<CustomOrderButtonProps> = ({
  cart,
  dict,
  "data-testid": dataTestId,
}) => {
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const handlePlaceOrder = async () => {
    setSubmitting(true)
    setErrorMessage(null)

    const res = await placeCustomOrder(cart.id)

    if (res && !res.ok) {
      setErrorMessage(errorText(dict, res.code))
      setSubmitting(false)
    }
  }

  return (
    <>
      <Button
        disabled={submitting}
        isLoading={submitting}
        onClick={handlePlaceOrder}
        size="large"
        data-testid={dataTestId}
      >
        {dict["checkout.placeOrder"]}
      </Button>
      <ErrorMessage
        error={errorMessage}
        data-testid="custom-order-error-message"
      />
    </>
  )
}

export default CustomOrderButton
