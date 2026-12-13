import { Dictionary } from "@lib/i18n"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import StickerArt, { StickerName } from "../sticker-art"

type Float = { name: StickerName; cls: string; rot: number; size: number }

// Colourful stickers floating around the headline, as in the reference layout.
const LEFT: Float[] = [
  { name: "smile", cls: "left-[3%] top-6", rot: -10, size: 150 },
  { name: "planet", cls: "left-[11%] top-[210px]", rot: 8, size: 112 },
  { name: "alpha", cls: "left-[1%] top-[330px]", rot: -14, size: 92 },
]
const RIGHT: Float[] = [
  { name: "rocket", cls: "right-[4%] top-4", rot: 18, size: 150 },
  { name: "hilsa", cls: "right-[12%] top-[205px]", rot: -8, size: 124 },
  { name: "mushroom", cls: "right-[2%] top-[320px]", rot: 9, size: 104 },
]

export default function Hero({ dict }: { dict: Dictionary }) {
  return (
    <section className="relative overflow-hidden bg-[var(--rk-navy)] text-white">
      {[...LEFT, ...RIGHT].map((s) => (
        <StickerArt
          key={s.name}
          name={s.name}
          className={`absolute hidden small:block ${s.cls}`}
          style={{ width: s.size, transform: `rotate(${s.rot}deg)` }}
        />
      ))}

      <div className="content-container relative z-10 flex flex-col items-center py-12 text-center small:py-20">
        <div className="mb-6 flex gap-3 small:hidden" aria-hidden="true">
          {(["smile", "rocket", "mushroom", "hilsa"] as StickerName[]).map((n, i) => (
            <StickerArt key={n} name={n} className="w-16" style={{ transform: `rotate(${i % 2 ? 8 : -8}deg)` }} />
          ))}
        </div>

        <h1 className="rk-display text-5xl xsmall:text-6xl small:text-7xl">
          <span className="block">{dict["hero.l1"]}</span>
          <span className="my-1 inline-block rounded-xl bg-[var(--rk-yellow)] px-4 text-[var(--rk-navy)]">
            {dict["hero.l2"]}
          </span>
          <span className="block">{dict["hero.l3"]}</span>
        </h1>

        <p className="mt-6 text-xl font-semibold">{dict["hero.offer"]}</p>
        <p className="mt-1 text-white/75">{dict["hero.offerSub"]}</p>

        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <LocalizedClientLink
            href="/custom"
            className="rounded-rounded bg-[var(--rk-yellow)] px-7 py-3 font-semibold text-[var(--rk-navy)] hover:brightness-95"
          >
            {dict["hero.cta"]} →
          </LocalizedClientLink>
          <LocalizedClientLink
            href="/store"
            className="rounded-rounded border border-white/40 px-7 py-3 font-semibold hover:bg-white/10"
          >
            {dict["hero.cta2"]} →
          </LocalizedClientLink>
        </div>
      </div>
    </section>
  )
}
