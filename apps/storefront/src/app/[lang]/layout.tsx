import { getRegion } from "@lib/data/regions"
import { DEFAULT_COUNTRY_CODE, isLang } from "@lib/util/lang"
import { notFound } from "next/navigation"

export default async function LangLayout(props: {
  children: React.ReactNode
  params: Promise<{ lang: string }>
}) {
  const { lang } = await props.params

  // Only /bn and /en exist, and the store needs its Bangladesh region.
  if (!isLang(lang) || !(await getRegion(DEFAULT_COUNTRY_CODE))) {
    notFound()
  }

  return props.children
}
