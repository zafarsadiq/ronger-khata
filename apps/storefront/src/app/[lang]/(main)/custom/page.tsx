import { retrieveCustomer } from "@lib/data/customer"
import { listProducts } from "@lib/data/products"
import { getRegion } from "@lib/data/regions"
import { getDictionary } from "@lib/i18n"
import Configurator from "@modules/custom-stickers/components/configurator"
import { Metadata } from "next"
import { notFound } from "next/navigation"
import { DEFAULT_COUNTRY_CODE } from "@lib/util/lang"

export const metadata: Metadata = {
  title: "Custom stickers",
}

export default async function CustomStickersPage(props: {
  params: Promise<{ lang: string }>
  searchParams: Promise<{
    type?: string
    shape?: string
    cut?: string
    finish?: string
    backing?: string
  }>
}) {
  const { lang } = await props.params
  const countryCode = DEFAULT_COUNTRY_CODE
  const { type, shape, cut, finish, backing } = await props.searchParams
  const initialOptions = Object.fromEntries(
    Object.entries({ shape, cut, finish, backing }).filter(([, v]) => !!v)
  )
  const region = await getRegion(countryCode)

  if (!region) {
    return notFound()
  }

  const [{ dict, locale }, customer, listing] = await Promise.all([
    getDictionary(),
    retrieveCustomer(),
    listProducts({
      countryCode,
      queryParams: { limit: 100, fields: "id,title,handle,metadata,*variants" },
    }),
  ])

  // Custom sticker products are ordinary products with `metadata.custom_sticker`
  // set. Their category picks the pricing override. The first variant is used.
  const products = listing.response.products.flatMap((p) => {
    const flag = p.metadata?.custom_sticker
    const variantId = p.variants?.[0]?.id

    return (flag === true || flag === "true") && variantId && p.handle
      ? [{ handle: p.handle, title: p.title, variantId }]
      : []
  })
  // The base printed-vinyl product is the default selection.
  products.sort(
    (a, b) => Number(b.handle === "printed-vinyl") - Number(a.handle === "printed-vinyl")
  )

  return (
    <div className="content-container py-12">
      <Configurator
        dict={dict}
        locale={locale}
        lang={lang}
        countryCode={countryCode}
        currencyCode={region.currency_code}
        products={products}
        initialType={type}
        initialOptions={initialOptions}
        loggedIn={!!customer}
        limits={{
          min: Number(process.env.STICKER_MIN_SIZE_IN ?? 1),
          max: Number(process.env.STICKER_MAX_SIZE_IN ?? 12),
          maxMb: Number(process.env.STICKER_UPLOAD_MAX_MB ?? 50),
          mimeTypes: (
            process.env.STICKER_UPLOAD_MIME_TYPES ??
            "image/png,image/jpeg,image/svg+xml,application/pdf"
          ).split(","),
        }}
      />
    </div>
  )
}
