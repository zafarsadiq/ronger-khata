import { listProducts } from "@lib/data/products"
import { Dictionary } from "@lib/i18n"
import { HttpTypes } from "@medusajs/types"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import ProductPreview from "@modules/products/components/product-preview"

// Pre-made stickers on the home page. Custom sticker products are skipped.
export default async function ReadyMade({
  dict,
  countryCode,
  region,
}: {
  dict: Dictionary
  countryCode: string
  region: HttpTypes.StoreRegion
}) {
  const {
    response: { products },
  } = await listProducts({ countryCode, queryParams: { limit: 24 } })

  const ready = products
    .filter((p) => !(p.metadata?.custom_sticker === true || p.metadata?.custom_sticker === "true"))
    .slice(0, 8)

  if (!ready.length) {
    return null
  }

  return (
    <section id="ready-made" className="bg-white py-10 text-[var(--rk-navy)] small:py-14">
      <div className="content-container">
        <div className="mb-8 flex flex-col gap-3 small:flex-row small:items-end small:justify-between">
          <h2 className="rk-display max-w-xl text-4xl small:text-5xl">{dict["ready.title"]}</h2>
          <p className="max-w-sm text-[#4d6280]">{dict["ready.sub"]}</p>
        </div>
        <ul className="grid grid-cols-2 gap-x-4 gap-y-8 small:grid-cols-4">
          {ready.map((product) => (
            <li key={product.id}>
              <ProductPreview product={product} region={region} isFeatured />
            </li>
          ))}
        </ul>
        <div className="mt-10 text-center">
          <LocalizedClientLink
            href="/store"
            className="inline-flex items-center gap-2 rounded-rounded bg-[var(--rk-yellow)] px-6 py-3 font-semibold text-[var(--rk-navy)] hover:brightness-95"
          >
            {dict["ready.cta"]} →
          </LocalizedClientLink>
        </div>
      </div>
    </section>
  )
}
