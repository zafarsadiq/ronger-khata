import { Metadata } from "next"
import StoreTemplate from "@modules/store/templates"
import { STORE_CURRENCY_CODE } from "@lib/util/lang"

export const metadata: Metadata = {
  title: "Store",
  description: "Explore all of our products.",
}

export default function StorePage() {
  return <StoreTemplate currencyCode={STORE_CURRENCY_CODE} />
}
