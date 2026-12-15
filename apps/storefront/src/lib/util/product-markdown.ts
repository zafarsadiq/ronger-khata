import { HttpTypes } from "@medusajs/types"
import { isVariantInStock } from "./inventory"
import { STORE_CURRENCY_CODE } from "@lib/util/lang"
import { convertToLocale } from "./money"
import { getPricedVariants } from "./product-structured-data"
import { formatDayRange, getRegionPolicies } from "./store-policies"

export const renderProductMarkdown = ({
  product,
  region,
  origin,
  lang,
  countryCode,
}: {
  product: HttpTypes.StoreProduct
  region: HttpTypes.StoreRegion
  origin: string
  lang: string
  countryCode: string
}) => {
  const base = `${origin}/${lang}`
  const productUrl = `${base}/products/${product.handle}`
  const currency = STORE_CURRENCY_CODE
  const policies = getRegionPolicies(region)
  const optionTitles = new Map(
    (product.options ?? []).map((option) => [option.id, option.title])
  )

  const policyLines = policies
    ? `
- Shipping: ${
        policies.shippingRate === 0
          ? "free"
          : convertToLocale({ amount: policies.shippingRate, currency_code: currency })
      }, ships in ${formatDayRange(policies.handlingDays)} business days, delivery ${formatDayRange(policies.transitDays)} business days
- Returns: within ${policies.returnWindowDays} days of delivery, ${
        policies.freeReturns ? "free return shipping" : "return shipping paid by the customer"
      }`
    : ""

  const variants = getPricedVariants(product)
  const variantRows = variants.map((variant) => {
    const options = (variant.options ?? [])
      .map((value) => `${optionTitles.get(value.option_id ?? "") ?? "Option"}: ${value.value}`)
      .join(", ")
    const price = convertToLocale({
      amount: variant.calculated_price!.calculated_amount!,
      currency_code: currency,
    })
    const stock = isVariantInStock(variant) ? "In stock" : "Out of stock"
    return `| ${options || variant.title} | ${variant.sku ?? ""} | ${price} | ${stock} | \`${variant.id}\` |`
  })

  return `# ${product.title}

${product.description ?? ""}

- URL: ${productUrl}
- Availability: ${variants.some(isVariantInStock) ? "In stock" : "Out of stock"}${policyLines}

## Variants

| Options | SKU | Price | Availability | Variant ID |
| --- | --- | --- | --- | --- |
${variantRows.join("\n")}

## Buy

- Add to cart: POST \`variant_id={variant_id}&quantity={n}\` (form-encoded) to ${base}/cart/add
- Checkout link: ${origin}/buy/{variant_id}:{quantity}?context/address_country=${countryCode.toUpperCase()}

## Policies

- [Shipping information](${base}/shipping)
- [Return policy](${base}/returns)
- [Terms of service](${base}/terms)
- [Privacy policy](${base}/privacy)
- [Contact](${base}/contact)
`
}
