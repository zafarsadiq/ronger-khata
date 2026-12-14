import { Metadata } from "next"
import { DEFAULT_COUNTRY_CODE } from "@lib/util/lang"

import Hero from "@modules/home/components/hero"
import {
  BannerBand,
  Faq,
  FinalCta,
  Guarantee,
  Materials,
  Reviews,
  Steps,
  TrustStrip,
  TypeGrid,
} from "@modules/home/components/sections"
import { getDictionary } from "@lib/i18n"
import ReadyMade from "@modules/home/components/ready-made"
import { getRegion, listRegions } from "@lib/data/regions"
import { toJsonLd } from "@lib/util/product-structured-data"
import { LANGS } from "@lib/util/lang"
import { getSiteOrigin, STORE_NAME } from "@lib/util/site"
import { buildRegionsReturnPolicies } from "@lib/util/store-policies"


export async function generateMetadata(props: {
  params: Promise<{ lang: string }>
}): Promise<Metadata> {
  const { lang } = await props.params
  const [origin, { dict }] = await Promise.all([
    getSiteOrigin(),
    getDictionary(),
  ])

  return {
    title: `${dict["brand.name"]} · ${dict["hero.l1"]} ${dict["hero.l2"]} ${dict["hero.l3"]}`,
    description: dict["steps.sub"],
    alternates: {
      canonical: `${origin}/${lang}`,
      languages: {
        ...Object.fromEntries(LANGS.map((l) => [l, `${origin}/${l}`])),
        "x-default": `${origin}/en`,
      },
    },
  }
}

export default async function Home(props: {
  params: Promise<{ lang: string }>
}) {
  const params = await props.params

  const { lang } = params
  const countryCode = DEFAULT_COUNTRY_CODE

  const region = await getRegion(countryCode)
  const { dict } = await getDictionary()

  if (!region) {
    return null
  }

  const [origin, regions] = await Promise.all([getSiteOrigin(), listRegions()])
  const homeUrl = `${origin}/${lang}`
  const returnPolicies = buildRegionsReturnPolicies(regions)
  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: STORE_NAME,
      url: origin,
      ...(returnPolicies.length
        ? { hasMerchantReturnPolicy: returnPolicies }
        : {}),
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: STORE_NAME,
      url: homeUrl,
      potentialAction: {
        "@type": "SearchAction",
        target: {
          "@type": "EntryPoint",
          urlTemplate: `${homeUrl}/search?q={search_term_string}`,
        },
        "query-input": "required name=search_term_string",
      },
    },
  ]

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: toJsonLd(structuredData) }}
      />
      <Hero dict={dict} />
      <TrustStrip dict={dict} />
      <TypeGrid dict={dict} />
      <ReadyMade dict={dict} countryCode={countryCode} region={region} />
      <BannerBand dict={dict} />
      <Materials dict={dict} />
      <Steps dict={dict} />
      <Reviews dict={dict} />
      <Guarantee dict={dict} />
      <Faq dict={dict} />
      <FinalCta dict={dict} />
    </>
  )
}
