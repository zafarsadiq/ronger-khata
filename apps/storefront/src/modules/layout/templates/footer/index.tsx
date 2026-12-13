import { getDictionary } from "@lib/i18n"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

export default async function Footer() {
  const { dict } = await getDictionary()
  const cols = [
    {
      title: dict["footer.shop"],
      links: [
        { href: "/custom", label: dict["footer.custom"] },
        { href: "/store", label: dict["footer.ready"] },
        { href: "/#banners", label: dict["footer.banners"] },
      ],
    },
    {
      title: dict["footer.help"],
      links: [
        { href: "/shipping", label: dict["footer.shipping"] },
        { href: "/contact", label: dict["footer.contact"] },
        { href: "/#faq", label: dict["footer.faq"] },
      ],
    },
    {
      title: dict["footer.company"],
      links: [
        { href: "/returns", label: dict["footer.returns"] },
        { href: "/terms", label: dict["footer.terms"] },
        { href: "/privacy", label: dict["footer.privacy"] },
      ],
    },
  ]

  return (
    <footer className="w-full bg-[#031225] text-white">
      <div className="content-container grid gap-10 py-14 xsmall:grid-cols-2 small:grid-cols-[2fr_1fr_1fr_1fr]">
        <div>
          <span className="inline-block rounded-md bg-[var(--rk-yellow)] px-2 py-0.5 text-xl font-extrabold text-[var(--rk-navy)]">
            {dict["brand.name"]}
          </span>
          <p className="mt-3 max-w-xs text-white/70">{dict["footer.tagline"]}</p>
        </div>
        {cols.map((c) => (
          <nav key={c.title} aria-label={c.title} className="flex flex-col gap-2">
            <b>{c.title}</b>
            {c.links.map((l) => (
              <LocalizedClientLink
                key={l.href}
                href={l.href}
                className="text-white/70 hover:text-white"
              >
                {l.label}
              </LocalizedClientLink>
            ))}
          </nav>
        ))}
      </div>
      <div className="content-container border-t border-white/10 py-5 text-sm text-white/60">
        © {new Date().getFullYear()} {dict["brand.name"]}. {dict["footer.rights"]}
      </div>
    </footer>
  )
}
