import { CSSProperties, ReactNode } from "react"

export type StickerName =
  | "smile" | "rocket" | "planet" | "sunset" | "alpha" | "rickshaw"
  | "hilsa" | "tea" | "mushroom" | "star" | "flower" | "cat"

type Art = { sil: ReactNode; art: ReactNode }

const INK = "#2a1a5e"

// Points of a regular star, used by the star and sparkle shapes.
function star(cx: number, cy: number, outer: number, inner: number, n = 5) {
  return Array.from({ length: n * 2 }, (_, i) => {
    const r = i % 2 ? inner : outer
    const a = (Math.PI * i) / n - Math.PI / 2
    return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`
  }).join(" ")
}

const petals = Array.from({ length: 6 }, (_, i) => {
  const a = (Math.PI * 2 * i) / 6
  return { x: 60 + 26 * Math.cos(a), y: 60 + 26 * Math.sin(a) }
})

// Full-colour sticker illustrations. Every sticker has a white die-cut border
// (the `sil` silhouette drawn with a thick white stroke under the artwork).
const ART: Record<StickerName, Art> = {
  smile: {
    sil: <circle cx="60" cy="60" r="44" />,
    art: (
      <>
        <circle cx="60" cy="60" r="44" fill="#ffd23f" />
        <circle cx="60" cy="60" r="39" fill="none" stroke="#6c4cf5" strokeWidth="5" />
        <circle cx="35" cy="68" r="7" fill="#ff7a9c" />
        <circle cx="85" cy="68" r="7" fill="#ff7a9c" />
        <ellipse cx="46" cy="50" rx="6" ry="9" fill={INK} />
        <ellipse cx="74" cy="50" rx="6" ry="9" fill={INK} />
        <circle cx="48" cy="46" r="2.5" fill="#fff" />
        <circle cx="76" cy="46" r="2.5" fill="#fff" />
        <path d="M36 66 Q60 96 84 66 Z" fill={INK} />
        <path d="M49 79 Q60 92 71 79 Q60 74 49 79Z" fill="#ff5d7a" />
      </>
    ),
  },
  rocket: {
    sil: (
      <>
        <path d="M60 8 C84 26 88 54 80 80 L40 80 C32 54 36 26 60 8Z" />
        <path d="M42 62 L22 92 L46 82Z M78 62 L98 92 L74 82Z M48 80 L60 114 L72 80Z" />
      </>
    ),
    art: (
      <>
        <path d="M48 80 L60 112 L72 80Z" fill="#ff7b00" />
        <path d="M54 80 L60 100 L66 80Z" fill="#ffd23f" />
        <path d="M42 62 L24 90 L46 82Z M78 62 L96 90 L74 82Z" fill="#ffb703" />
        <path d="M60 8 C84 26 88 54 80 80 L40 80 C32 54 36 26 60 8Z" fill="#ff4f8b" />
        <path d="M60 8 C70 16 76 26 78 36 L42 36 C44 26 50 16 60 8Z" fill="#ff86b3" />
        <circle cx="60" cy="52" r="11" fill="#4cc9f0" stroke="#fff" strokeWidth="4" />
        <circle cx="56" cy="48" r="3" fill="#fff" />
        <rect x="40" y="68" width="40" height="6" fill="#ffd23f" />
      </>
    ),
  },
  planet: {
    sil: (
      <>
        <circle cx="60" cy="60" r="34" />
        <ellipse cx="60" cy="62" rx="54" ry="16" transform="rotate(-20 60 62)" />
      </>
    ),
    art: (
      <>
        <g transform="rotate(-20 60 62)">
          <path d="M6 62 A54 16 0 0 1 114 62" fill="none" stroke="#ffb703" strokeWidth="8" />
        </g>
        <circle cx="60" cy="60" r="32" fill="#7b5cff" />
        <path d="M30 48 Q60 36 90 48 Q60 56 30 48Z" fill="#a58bff" />
        <path d="M28 68 Q60 58 92 70 Q60 82 28 68Z" fill="#5b3df5" />
        <circle cx="74" cy="42" r="5" fill="#ff7ab6" />
        <circle cx="46" cy="74" r="4" fill="#4cc9f0" />
        <g transform="rotate(-20 60 62)">
          <path d="M6 62 A54 16 0 0 0 114 62" fill="none" stroke="#ffb703" strokeWidth="8" />
        </g>
      </>
    ),
  },
  sunset: {
    sil: <rect x="14" y="14" width="92" height="92" rx="22" />,
    art: (
      <>
        <defs>
          <linearGradient id="rk-sun" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffb703" />
            <stop offset="1" stopColor="#ff4f8b" />
          </linearGradient>
          <clipPath id="rk-sun-clip">
            <rect x="14" y="14" width="92" height="92" rx="22" />
          </clipPath>
        </defs>
        <g clipPath="url(#rk-sun-clip)">
          <rect x="14" y="14" width="92" height="92" fill="url(#rk-sun)" />
          <circle cx="60" cy="54" r="22" fill="#fff3b0" />
          <path d="M10 74 Q28 60 46 74 T82 74 T120 70 V110 H10Z" fill="#14b8a6" />
          <path d="M10 88 Q28 76 46 88 T82 88 T120 84 V110 H10Z" fill="#0a7ea4" />
        </g>
      </>
    ),
  },
  alpha: {
    sil: <circle cx="60" cy="60" r="44" />,
    art: (
      <>
        <circle cx="60" cy="60" r="44" fill="#ff5d3b" />
        <circle cx="60" cy="60" r="36" fill="none" stroke="#ffd23f" strokeWidth="3" strokeDasharray="4 5" />
        <text
          x="60" y="82" textAnchor="middle" fontSize="62" fontWeight="700" fill="#fff"
          fontFamily="var(--font-hind), sans-serif"
        >
          অ
        </text>
      </>
    ),
  },
  rickshaw: {
    sil: <rect x="12" y="22" width="96" height="76" rx="26" />,
    art: (
      <>
        <rect x="12" y="22" width="96" height="76" rx="26" fill="#20c4b0" />
        <path d="M32 64 A28 28 0 0 1 88 64Z" fill="#ff4f8b" />
        <path d="M60 36 V64 M46 40 L52 64 M74 40 L68 64" stroke="#fff" strokeWidth="3" />
        <rect x="30" y="64" width="60" height="14" rx="4" fill="#ffb703" />
        <circle cx="40" cy="84" r="10" fill={INK} />
        <circle cx="80" cy="84" r="10" fill={INK} />
        <circle cx="40" cy="84" r="3.5" fill="#ffd23f" />
        <circle cx="80" cy="84" r="3.5" fill="#ffd23f" />
      </>
    ),
  },
  hilsa: {
    sil: (
      <>
        <ellipse cx="54" cy="60" rx="42" ry="26" />
        <path d="M88 60 L114 38 L108 60 L114 82Z" />
      </>
    ),
    art: (
      <>
        <path d="M88 60 L112 40 L107 60 L112 80Z" fill="#ff7a59" />
        <ellipse cx="54" cy="60" rx="42" ry="26" fill="#5b9dff" />
        <path d="M14 62 Q54 94 94 62 Q54 76 14 62Z" fill="#cfe6ff" />
        <path d="M40 40 Q48 60 40 80 M56 36 Q64 60 56 84 M72 40 Q78 60 72 78" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="2.5" />
        <circle cx="26" cy="54" r="6" fill="#fff" />
        <circle cx="25" cy="54" r="3" fill={INK} />
        <path d="M34 48 Q38 60 34 72" fill="none" stroke="#2f6fd6" strokeWidth="3" />
      </>
    ),
  },
  tea: {
    sil: (
      <>
        <rect x="22" y="44" width="62" height="48" rx="16" />
        <path d="M84 54 h12 a12 12 0 0 1 0 24 h-12z" />
        <ellipse cx="53" cy="98" rx="44" ry="9" />
        <path d="M40 38 q-10 -9 0 -18 M58 38 q-10 -9 0 -18" fill="none" />
      </>
    ),
    art: (
      <>
        <path d="M40 38 q-10 -9 0 -18 M58 38 q-10 -9 0 -18" fill="none" stroke="#ff4f8b" strokeWidth="5" strokeLinecap="round" />
        <ellipse cx="53" cy="98" rx="44" ry="9" fill="#ffb703" />
        <path d="M84 54 h12 a12 12 0 0 1 0 24 h-12" fill="none" stroke="#14b8a6" strokeWidth="8" />
        <rect x="22" y="44" width="62" height="48" rx="16" fill="#3ec98b" />
        <ellipse cx="53" cy="48" rx="26" ry="6" fill="#a0522d" />
        <circle cx="42" cy="68" r="3.5" fill={INK} />
        <circle cx="64" cy="68" r="3.5" fill={INK} />
        <path d="M46 76 Q53 83 60 76" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      </>
    ),
  },
  mushroom: {
    sil: (
      <>
        <path d="M12 62 A48 42 0 0 1 108 62Z" />
        <rect x="38" y="58" width="44" height="42" rx="14" />
      </>
    ),
    art: (
      <>
        <rect x="38" y="58" width="44" height="42" rx="14" fill="#fff4d6" />
        <ellipse cx="60" cy="100" rx="30" ry="6" fill="#3ec98b" />
        <path d="M12 62 A48 42 0 0 1 108 62Z" fill="#ff3b3b" />
        <circle cx="38" cy="44" r="8" fill="#fff" />
        <circle cx="68" cy="30" r="9" fill="#fff" />
        <circle cx="90" cy="50" r="7" fill="#fff" />
        <circle cx="51" cy="76" r="3" fill={INK} />
        <circle cx="69" cy="76" r="3" fill={INK} />
        <path d="M54 84 Q60 90 66 84" fill="none" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
      </>
    ),
  },
  star: {
    sil: <polygon points={star(60, 64, 52, 26)} />,
    art: (
      <>
        <polygon points={star(60, 64, 52, 26)} fill="#ffd23f" stroke="#ff9f1c" strokeWidth="4" strokeLinejoin="round" />
        <circle cx="50" cy="64" r="3.5" fill={INK} />
        <circle cx="70" cy="64" r="3.5" fill={INK} />
        <circle cx="44" cy="72" r="4.5" fill="#ff7a9c" />
        <circle cx="76" cy="72" r="4.5" fill="#ff7a9c" />
        <path d="M54 72 Q60 80 66 72" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      </>
    ),
  },
  flower: {
    sil: (
      <>
        {petals.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r="22" />)}
        <circle cx="60" cy="60" r="24" />
      </>
    ),
    art: (
      <>
        {petals.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r="20" fill={i % 2 ? "#ff7ab6" : "#ff9ac9"} />
        ))}
        <circle cx="60" cy="60" r="20" fill="#ffd23f" />
        <circle cx="53" cy="57" r="3" fill={INK} />
        <circle cx="67" cy="57" r="3" fill={INK} />
        <path d="M53 66 Q60 73 67 66" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      </>
    ),
  },
  cat: {
    sil: (
      <>
        <circle cx="60" cy="66" r="38" />
        <path d="M24 44 L28 12 L52 30Z M96 44 L92 12 L68 30Z" />
      </>
    ),
    art: (
      <>
        <path d="M24 44 L28 12 L52 30Z M96 44 L92 12 L68 30Z" fill="#ff9f45" />
        <path d="M31 36 L33 21 L45 31Z M89 36 L87 21 L75 31Z" fill="#ffb3c7" />
        <circle cx="60" cy="66" r="38" fill="#ff9f45" />
        <path d="M60 30 V44 M48 32 L50 44 M72 32 L70 44" stroke="#e5731a" strokeWidth="4" strokeLinecap="round" />
        <ellipse cx="45" cy="62" rx="5" ry="7" fill={INK} />
        <ellipse cx="75" cy="62" rx="5" ry="7" fill={INK} />
        <circle cx="46.5" cy="59" r="2" fill="#fff" />
        <circle cx="76.5" cy="59" r="2" fill="#fff" />
        <path d="M54 74 L66 74 L60 81Z" fill="#ff5d7a" />
        <path d="M60 81 Q52 90 46 84 M60 81 Q68 90 74 84" fill="none" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
        <path d="M30 74 H18 M30 80 L19 85 M90 74 H102 M90 80 L101 85" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
      </>
    ),
  },
}

type Props = {
  name: StickerName
  className?: string
  style?: CSSProperties
  // "holo" adds a rainbow sheen, "sparkle" adds glitter stars.
  finish?: "holo" | "sparkle"
}

export default function StickerArt({ name, className, style, finish }: Props) {
  const { sil, art } = ART[name]

  return (
    <svg
      viewBox="0 0 120 120"
      aria-hidden="true"
      className={className}
      style={{ filter: "drop-shadow(0 6px 8px rgba(0,0,0,.28))", ...style }}
    >
      <g fill="#fff" stroke="#fff" strokeWidth="12" strokeLinejoin="round">
        {sil}
      </g>
      {art}
      {finish === "holo" && (
        <>
          <defs>
            <linearGradient id="rk-holo" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#ff5fa2" />
              <stop offset=".35" stopColor="#ffe066" />
              <stop offset=".65" stopColor="#4cd9ff" />
              <stop offset="1" stopColor="#b388ff" />
            </linearGradient>
          </defs>
          <g fill="url(#rk-holo)" stroke="none" opacity=".55" style={{ mixBlendMode: "color" }}>
            {sil}
          </g>
        </>
      )}
      {finish === "sparkle" && (
        <g fill="#fff" stroke="#ffd23f" strokeWidth="1.5">
          <polygon points={star(22, 26, 9, 2.5, 4)} />
          <polygon points={star(98, 38, 7, 2, 4)} />
          <polygon points={star(88, 100, 9, 2.5, 4)} />
          <polygon points={star(30, 96, 5, 1.5, 4)} />
        </g>
      )}
    </svg>
  )
}
