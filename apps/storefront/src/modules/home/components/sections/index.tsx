import { Dictionary } from "@lib/i18n"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import StickerArt, { StickerName } from "../sticker-art"

type Props = { dict: Dictionary }
type Key = keyof Dictionary

const t = (dict: Dictionary, k: string) => dict[k as Key]

const btn =
  "inline-flex items-center gap-2 rounded-rounded bg-[var(--rk-yellow)] px-6 py-3 font-semibold text-[var(--rk-navy)] hover:brightness-95"
const card = "rounded-large border border-[#e8e0cf] bg-white p-5 text-[var(--rk-navy)]"
const Wrap = ({ children, id }: { children: React.ReactNode; id?: string }) => (
  <section id={id} className="bg-[var(--rk-paper)] py-8 text-[var(--rk-navy)] small:py-10">
    <div className="content-container">{children}</div>
  </section>
)
const Head = ({ title, sub }: { title: string; sub?: string }) => (
  <div className="mb-8 flex flex-col gap-3 small:flex-row small:items-end small:justify-between">
    <h2 className="rk-display max-w-xl text-4xl small:text-5xl">{title}</h2>
    {sub && <p className="max-w-sm text-[#566a85]">{sub}</p>}
  </div>
)

export function TrustStrip({ dict }: Props) {
  const icons = ["✅", "👀", "☀️", "🖨️"]

  return (
    <section className="border-b border-[#e8e0cf] bg-white text-[var(--rk-navy)]">
      <div className="content-container grid grid-cols-1 gap-4 py-5 xsmall:grid-cols-2 small:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="flex items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[var(--rk-paper)] text-lg">
              {icons[i - 1]}
            </span>
            <div className="leading-snug">
              <b className="block text-sm">{t(dict, `trust.${i}.t`)}</b>
              <span className="text-sm text-[#566a85]">{t(dict, `trust.${i}.d`)}</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

type Tile = {
  type: string
  href: string
  bg: string
  stickers: { name: StickerName; cls: string; rot: number; finish?: "holo" | "sparkle" }[]
}

// Each tile shows its format with colourful sticker art on a pastel background.
const TILES: Tile[] = [
  { type: "die-cut", href: "/custom?cut=die-cut", bg: "#fdeadb", stickers: [{ name: "smile", cls: "w-[62%]", rot: -6 }] },
  { type: "circle", href: "/custom?shape=circle", bg: "#e8e3fb", stickers: [{ name: "alpha", cls: "w-[58%]", rot: 6 }] },
  { type: "holographic", href: "/custom?type=holographic", bg: "#dff0fb", stickers: [{ name: "planet", cls: "w-[66%]", rot: -8, finish: "holo" }] },
  { type: "rectangle", href: "/custom?shape=rectangle", bg: "#dcf6ec", stickers: [{ name: "sunset", cls: "w-[60%]", rot: 4 }] },
  {
    type: "kiss-cut",
    href: "/custom?cut=kiss-cut",
    bg: "#fde3ee",
    stickers: [
      { name: "rickshaw", cls: "absolute left-[8%] top-[14%] w-[46%]", rot: -8 },
      { name: "hilsa", cls: "absolute right-[8%] bottom-[14%] w-[46%]", rot: 8 },
    ],
  },
  {
    type: "sticker-sheet",
    href: "/custom?type=sticker-sheets",
    bg: "#fff3c8",
    stickers: [
      { name: "cat", cls: "absolute left-[10%] top-[10%] w-[36%]", rot: -6 },
      { name: "flower", cls: "absolute right-[10%] top-[12%] w-[36%]", rot: 8 },
      { name: "star", cls: "absolute left-[12%] bottom-[10%] w-[36%]", rot: 6 },
      { name: "mushroom", cls: "absolute right-[10%] bottom-[10%] w-[36%]", rot: -8 },
    ],
  },
  { type: "magnet", href: "/custom?type=magnets", bg: "#e6ecf4", stickers: [{ name: "hilsa", cls: "w-[62%]", rot: -4 }] },
  { type: "clear", href: "/custom?type=clear", bg: "#e9f6ff", stickers: [{ name: "tea", cls: "w-[58%]", rot: 5, finish: "sparkle" }] },
]

export function TypeGrid({ dict }: Props) {
  return (
    <Wrap id="types">
      <Head title={dict["types.title"]} sub={dict["types.sub"]} />
      <div className="grid grid-cols-2 gap-4 small:grid-cols-4">
        {TILES.map((tile) => (
          <LocalizedClientLink
            key={tile.type}
            href={tile.href}
            className="group overflow-hidden rounded-large border border-[#e8e0cf] bg-white"
          >
            <div
              className="relative grid aspect-[4/3] place-items-center overflow-hidden"
              style={{ background: tile.bg }}
            >
              {tile.type === "sticker-sheet" && (
                <div className="absolute inset-[8%] rounded-xl bg-white shadow-sm" />
              )}
              {tile.type === "magnet" && (
                <div className="absolute inset-x-[14%] top-[20%] bottom-[20%] rounded-2xl bg-[#c3cddb]" />
              )}
              {tile.type === "clear" && (
                <div
                  className="absolute inset-0 opacity-70"
                  style={{
                    background:
                      "repeating-conic-gradient(#d7e8f5 0 25%, #fff 0 50%) 0 0 / 18px 18px",
                  }}
                />
              )}
              {tile.stickers.map((s) => (
                <StickerArt
                  key={s.name}
                  name={s.name}
                  finish={s.finish}
                  className={`${s.cls} transition-transform duration-300 group-hover:scale-105`}
                  style={{ transform: `rotate(${s.rot}deg)` }}
                />
              ))}
            </div>
            <div className="p-4">
              <b className="block">{t(dict, `types.${tile.type}`)}</b>
              <span className="block text-sm text-[#566a85]">
                {t(dict, `types.${tile.type}.d`)}
              </span>
              <span className="mt-2 block text-sm font-semibold">
                {dict["types.customize"]} →
              </span>
            </div>
          </LocalizedClientLink>
        ))}
      </div>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-5">
        <LocalizedClientLink href="/custom" className={btn}>
          {dict["types.browse"]} →
        </LocalizedClientLink>
        <LocalizedClientLink href="/store" className="font-semibold underline">
          {dict["types.best"]}
        </LocalizedClientLink>
      </div>
    </Wrap>
  )
}

export function BannerBand({ dict }: Props) {
  return (
    <Wrap id="banners">
      <div className="grid items-center gap-8 rounded-large bg-[#fdeadb] p-6 small:grid-cols-2 small:p-12">
        <div>
          <span className="rounded-full bg-[var(--rk-yellow)] px-3 py-0.5 text-sm font-bold">
            {dict["banner.badge"]}
          </span>
          <h2 className="rk-display mt-3 text-4xl small:text-5xl">{dict["banner.title"]}</h2>
          <p className="mt-3 max-w-md text-[#566a85]">{dict["banner.sub"]}</p>
          <div className="mt-5 grid gap-3 xsmall:grid-cols-2">
            {[1, 2].map((i) => (
              <div key={i} className={card}>
                <b className="block">{t(dict, `banner.o${i}`)}</b>
                <span className="text-sm text-[#566a85]">{t(dict, `banner.o${i}d`)}</span>
              </div>
            ))}
          </div>
          <LocalizedClientLink href="/contact" className={`${btn} mt-6`}>
            {dict["banner.cta"]} →
          </LocalizedClientLink>
        </div>
        <div className="grid justify-items-center" aria-hidden="true">
          <div className="w-full max-w-md rotate-[-4deg] rounded-2xl bg-[var(--rk-yellow)] p-3 shadow-xl">
            <div className="relative rounded-xl border-[3px] border-dashed border-[var(--rk-navy)] px-4 py-8 text-center">
              <StickerArt name="star" className="absolute -left-5 -top-6 w-16 rotate-[-12deg]" />
              <StickerArt name="flower" className="absolute -right-5 -bottom-6 w-16 rotate-[10deg]" />
              <b className="rk-display block text-4xl">{dict["banner.mock1"]}</b>
              <span>{dict["banner.mock2"]}</span>
            </div>
          </div>
        </div>
      </div>
    </Wrap>
  )
}

export function Materials({ dict }: Props) {
  const collage: { name: StickerName; cls: string; rot: number }[] = [
    { name: "sunset", cls: "left-[4%] top-[6%] w-[40%]", rot: -6 },
    { name: "tea", cls: "right-[6%] top-[4%] w-[34%]", rot: 8 },
    { name: "alpha", cls: "left-[30%] top-[40%] w-[36%]", rot: -4 },
    { name: "rickshaw", cls: "right-[4%] bottom-[6%] w-[38%]", rot: 6 },
    { name: "mushroom", cls: "left-[6%] bottom-[6%] w-[28%]", rot: -10 },
  ]

  return (
    <Wrap>
      <div className="grid items-center gap-8 rounded-large bg-[#e8e3fb] p-6 small:grid-cols-2 small:p-12">
        <div className="relative aspect-[5/4] overflow-hidden rounded-large bg-[#fff3c8]" aria-hidden="true">
          {collage.map((c) => (
            <StickerArt
              key={c.name}
              name={c.name}
              className={`absolute ${c.cls}`}
              style={{ transform: `rotate(${c.rot}deg)` }}
            />
          ))}
        </div>
        <div>
          <h2 className="rk-display text-4xl small:text-5xl">{dict["mat.title"]}</h2>
          <p className="mt-3 text-[#566a85]">{dict["mat.sub"]}</p>
          <ul className="mt-5 flex flex-col gap-4">
            {[1, 2, 3].map((i) => (
              <li key={i} className="flex gap-3">
                <span className="mt-1 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[var(--rk-navy)] text-sm text-[var(--rk-yellow)]">
                  ✓
                </span>
                <span>
                  <b className="block">{t(dict, `mat.${i}.t`)}</b>
                  <span className="text-sm text-[#566a85]">{t(dict, `mat.${i}.d`)}</span>
                </span>
              </li>
            ))}
          </ul>
          <LocalizedClientLink href="/custom" className={`${btn} mt-6`}>
            {dict["mat.cta"]} →
          </LocalizedClientLink>
        </div>
      </div>
    </Wrap>
  )
}

export function Steps({ dict }: Props) {
  const art: StickerName[] = ["cat", "star", "smile", "rocket"]

  return (
    <Wrap>
      <div className="mb-8 text-center">
        <h2 className="rk-display text-4xl small:text-5xl">{dict["steps.title"]}</h2>
        <p className="mt-2 text-[#566a85]">{dict["steps.sub"]}</p>
      </div>
      <div className="grid gap-4 xsmall:grid-cols-2 small:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className={`${card} relative overflow-hidden`}>
            <span className="rk-display absolute right-3 top-1 text-6xl text-[#e8e0cf]">{i}</span>
            <StickerArt name={art[i - 1]} className="mb-3 w-20" style={{ transform: `rotate(${i % 2 ? -6 : 6}deg)` }} />
            <b className="block">{t(dict, `steps.${i}.t`)}</b>
            <span className="text-sm text-[#566a85]">{t(dict, `steps.${i}.d`)}</span>
          </div>
        ))}
      </div>
      <div className="mt-8 text-center">
        <LocalizedClientLink href="/custom" className={btn}>
          {dict["steps.cta"]} →
        </LocalizedClientLink>
        <p className="mt-2 text-sm text-[#566a85]">✓ {dict["steps.note"]}</p>
      </div>
    </Wrap>
  )
}

export function Reviews({ dict }: Props) {
  return (
    <section className="bg-[var(--rk-navy)] py-14 text-white">
      <div className="content-container grid items-center gap-8 small:grid-cols-[1fr_2fr]">
        <div>
          <h2 className="rk-display text-4xl small:text-5xl">{dict["rev.title"]}</h2>
          <p className="mt-3 text-white/70">{dict["rev.sub"]}</p>
        </div>
        <div className="grid gap-4 xsmall:grid-cols-2">
          {[1, 2].map((i) => (
            <figure key={i} className={card}>
              <div className="text-[var(--rk-yellow)]" aria-hidden="true">★★★★★</div>
              <blockquote className="mt-2">“{t(dict, `rev.${i}`)}”</blockquote>
              <figcaption className="mt-3 text-sm font-semibold">{dict["rev.who"]}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  )
}

export function Guarantee({ dict }: Props) {
  return (
    <Wrap>
      <div className="grid gap-8 rounded-large border-2 border-[var(--rk-navy)] bg-white p-6 small:grid-cols-2 small:p-12">
        <div>
          <h2 className="rk-display text-4xl small:text-5xl">{dict["guar.title"]}</h2>
          <p className="mt-3 text-[#566a85]">{dict["guar.sub"]}</p>
          <LocalizedClientLink href="/custom" className={`${btn} mt-6`}>
            {dict["guar.cta"]} →
          </LocalizedClientLink>
        </div>
        <ul className="flex flex-col gap-4">
          {[1, 2, 3, 4].map((i) => (
            <li key={i} className="flex gap-3">
              <span className="mt-1 text-[var(--rk-navy)]">✓</span>
              <span>
                <b className="block">{t(dict, `guar.${i}.t`)}</b>
                <span className="text-sm text-[#566a85]">{t(dict, `guar.${i}.d`)}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </Wrap>
  )
}

export function Faq({ dict }: Props) {
  return (
    <Wrap id="faq">
      <Head title={dict["faq.title"]} sub={dict["faq.sub"]} />
      <div className="flex flex-col gap-3">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <details key={i} className="group rounded-xl border border-[#e8e0cf] bg-white px-5 py-4">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
              {t(dict, `faq.${i}.q`)}
              <span className="text-xl transition-transform group-open:rotate-45" aria-hidden="true">+</span>
            </summary>
            <p className="mt-3 text-[#566a85]">{t(dict, `faq.${i}.a`)}</p>
          </details>
        ))}
      </div>
    </Wrap>
  )
}

export function FinalCta({ dict }: Props) {
  return (
    <Wrap>
      <div className="relative flex flex-col items-start justify-between gap-5 overflow-hidden rounded-large bg-[var(--rk-yellow)] p-8 small:flex-row small:items-center small:p-12">
        <StickerArt name="smile" className="absolute -right-6 -top-8 hidden w-40 rotate-[14deg] opacity-90 small:block" />
        <div className="relative max-w-xl">
          <h2 className="rk-display text-4xl">{dict["cta.title"]}</h2>
          <p className="mt-2">{dict["cta.sub"]}</p>
        </div>
        <LocalizedClientLink
          href="/custom"
          className="relative rounded-rounded bg-[var(--rk-navy)] px-7 py-3 font-semibold text-white hover:brightness-110"
        >
          {dict["cta.btn"]} →
        </LocalizedClientLink>
      </div>
    </Wrap>
  )
}
