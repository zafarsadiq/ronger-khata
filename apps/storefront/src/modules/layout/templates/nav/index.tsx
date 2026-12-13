import { Suspense } from "react"

import { listLocales } from "@lib/data/locales"
import { getLocale } from "@lib/data/locale-actions"
import { getDictionary } from "@lib/i18n"
import { listRegions } from "@lib/data/regions"
import { StoreRegion } from "@medusajs/types"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import CartButton from "@modules/layout/components/cart-button"
import Search from "@modules/layout/components/search"
import SideMenu from "@modules/layout/components/side-menu"

export default async function Nav() {
  const { dict } = await getDictionary()
  const [regions, locales, currentLocale] = await Promise.all([
    listRegions().then((regions: StoreRegion[]) => regions),
    listLocales(),
    getLocale(),
  ])

  const links = [
    { href: "/custom", label: dict["nav.custom"] },
    { href: "/store", label: dict["nav.shop"] },
    { href: "/#banners", label: dict["nav.banners"] },
    { href: "/#faq", label: dict["nav.faq"] },
  ]

  return (
    <>
      <div className="bg-[var(--rk-yellow)] px-3 py-2 text-center text-xs font-semibold text-[var(--rk-navy)]">
        {dict["announce"]}
      </div>
      <div className="sticky top-0 inset-x-0 z-50 group">
        <header className="relative h-16 mx-auto border-b duration-200 bg-white border-ui-border-base">
          <nav className="content-container flex items-center justify-between w-full h-full gap-6 text-small-regular text-[var(--rk-navy)]">
            <LocalizedClientLink
              href="/"
              className="flex items-center gap-1 text-xl font-extrabold"
              data-testid="nav-store-link"
            >
              <span className="rounded-md bg-[var(--rk-navy)] px-2 py-0.5 text-[var(--rk-yellow)]">
                {dict["brand.name"]}
              </span>
            </LocalizedClientLink>

            <div className="hidden small:flex items-center gap-1 mr-auto">
              {links.map((l) => (
                <LocalizedClientLink
                  key={l.href}
                  href={l.href}
                  className="rounded-lg px-3 py-2 font-medium hover:bg-[var(--rk-paper)]"
                >
                  {l.label}
                </LocalizedClientLink>
              ))}
            </div>

            <div className="flex items-center gap-x-5 h-full ml-auto small:ml-0">
              <Search />
              <LocalizedClientLink
                className="hidden small:block hover:text-ui-fg-base"
                href="/account"
                data-testid="nav-account-link"
              >
                {dict["nav.account"]}
              </LocalizedClientLink>
              <Suspense
                fallback={
                  <LocalizedClientLink
                    className="hover:text-ui-fg-base flex gap-2"
                    href="/cart"
                    data-testid="nav-cart-link"
                  >
                    Cart (0)
                  </LocalizedClientLink>
                }
              >
                <CartButton />
              </Suspense>
              {/* Menu keeps the language and country switchers reachable everywhere. */}
              <div className="h-full">
                <SideMenu
                  regions={regions}
                  locales={locales}
                  currentLocale={currentLocale}
                />
              </div>
            </div>
          </nav>
        </header>
      </div>
    </>
  )
}
