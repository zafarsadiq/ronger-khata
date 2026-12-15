"use client"

import { updateLocale } from "@lib/data/locale-actions"
import { Lang } from "@lib/util/lang"
import { usePathname, useRouter } from "next/navigation"
import { useTransition } from "react"

// Visible EN | বাংলা switch. The choice is saved in the locale cookie (so it wins
// over location next time), the cart locale is updated, and the URL language changes.
export default function LangSwitch({ lang }: { lang: Lang }) {
  const router = useRouter()
  const pathname = usePathname()
  const [pending, startTransition] = useTransition()
  const next: Lang = lang === "bn" ? "en" : "bn"

  return (
    <button
      type="button"
      disabled={pending}
      aria-label={next === "bn" ? "বাংলা" : "English"}
      data-testid="lang-switch"
      className="rounded-full border border-ui-border-base px-3 py-1 text-small-semi hover:bg-[var(--rk-paper)] disabled:opacity-50"
      onClick={() =>
        startTransition(async () => {
          await updateLocale(next)
          router.push(
            pathname.replace(/^\/(bn|en)/, `/${next}`) + window.location.search
          )
          router.refresh()
        })
      }
    >
      <span className={lang === "en" ? "font-bold" : "opacity-60"}>EN</span>
      {" | "}
      <span className={lang === "bn" ? "font-bold" : "opacity-60"}>বাংলা</span>
    </button>
  )
}
