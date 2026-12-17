"use client"

import { useEffect, useMemo, useRef, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import LoginModal from "./login-modal"
import type { SocialProvider } from "@lib/util/social-providers"
import {
  getArtworkUploadUrl,
  getPricing,
  getQuantityPrices,
  OptionKind,
  Quote,
  QuantityPrice,
  quoteSticker,
  StickerCatalog,
  submitCustomSticker,
} from "@lib/data/custom-stickers"
import {
  AppLocale,
  Dictionary,
  errorText,
  format,
  formatNumber,
  intlLocale,
} from "@lib/i18n"
import { convertToLocale } from "@lib/util/money"

export type CustomProductOption = {
  handle: string
  title: string
  variantId: string
}

type Props = {
  dict: Dictionary
  locale: AppLocale
  lang: string
  countryCode: string
  currencyCode: string
  products: CustomProductOption[]
  initialType?: string
  initialOptions?: Partial<Record<OptionKind, string>>
  loggedIn: boolean
  socialProviders: SocialProvider[]
  limits: { min: number; max: number; maxMb: number; mimeTypes: string[] }
}

const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, Number.isFinite(v) ? v : min))

export default function Configurator({
  dict,
  locale,
  lang,
  countryCode,
  currencyCode,
  products,
  initialType,
  initialOptions,
  loggedIn,
  socialProviders,
  limits,
}: Props) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [handle, setHandle] = useState(initialType ?? products[0]?.handle ?? "")
  const [width, setWidth] = useState(3)
  const [height, setHeight] = useState(3)
  const [quantity, setQuantity] = useState(100)
  const [rows, setRows] = useState<QuantityPrice[]>([])
  const [customQty, setCustomQty] = useState(false)
  const [lock, setLock] = useState(true)
  const [aspect, setAspect] = useState(1)
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState("")
  const [quote, setQuote] = useState<Quote | null>(null)
  const [error, setError] = useState("")
  const [loginOpen, setLoginOpen] = useState(false)
  const requestId = useRef(0)

  const product = products.find((p) => p.handle === handle)
  const [catalog, setCatalog] = useState<StickerCatalog | null>(null)
  const [selected, setSelected] = useState<Record<string, string>>(
    (initialOptions as Record<string, string>) ?? {}
  )
  const pricing = catalog?.pricing ?? null
  const money = (amount: number, digits: number) =>
    convertToLocale({
      amount,
      currency_code: currencyCode,
      locale: intlLocale(locale),
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    })
  const area = useMemo(() => Math.round(width * height * 100) / 100, [width, height])

  // The server is the only source of the price; refetch on every price input.
  useEffect(() => {
    if (!product || !catalog) {
      return
    }

    const id = ++requestId.current
    const t = setTimeout(async () => {
      const q = await quoteSticker({
        variant_id: product.variantId,
        width_in: width,
        height_in: height,
        quantity,
        options: selected,
      })

      if (id === requestId.current) {
        setQuote(q)
      }
    }, 250)

    return () => clearTimeout(t)
  }, [product, catalog, selected, width, height, quantity])

  useEffect(() => {
    if (!product) {
      return
    }

    getPricing(product.variantId).then((c) => {
      setCatalog(c)

      if (c) {
        // Keep a valid choice per kind: the previous one, else the default.
        setSelected((prev) =>
          Object.fromEntries(
            (Object.keys(c.options) as OptionKind[]).flatMap((kind) => {
              const list = c.options[kind]
              const pick =
                list.find((o) => o.code === prev[kind]) ??
                list.find((o) => o.is_default) ??
                list[0]

              return pick ? [[kind, pick.code]] : []
            })
          )
        )
      }
    })
  }, [product])

  // Price of every preset quantity for the current size and options.
  useEffect(() => {
    if (!product || !catalog) {
      return
    }

    let live = true
    const t = setTimeout(async () => {
      const res = await getQuantityPrices({
        variant_id: product.variantId,
        width_in: width,
        height_in: height,
        options: selected,
      })

      if (live) {
        setRows(res.ok ? res.rows : [])
      }
    }, 250)

    return () => {
      live = false
      clearTimeout(t)
    }
  }, [product, catalog, selected, width, height])

  useEffect(
    () => () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl)
      }
    },
    [previewUrl]
  )

  const setW = (v: number) => {
    const w = clamp(v, limits.min, limits.max)
    setWidth(w)
    if (lock) {
      setHeight(clamp(+(w / aspect).toFixed(2), limits.min, limits.max))
    }
  }

  const setH = (v: number) => {
    const h = clamp(v, limits.min, limits.max)
    setHeight(h)
    if (lock) {
      setWidth(clamp(+(h * aspect).toFixed(2), limits.min, limits.max))
    }
  }

  function onFile(f: File | undefined) {
    if (!f) {
      return
    }

    // Convenience check only. The server validates type and size again.
    if (!limits.mimeTypes.includes(f.type) || f.size > limits.maxMb * 1048576) {
      setError(errorText(dict, "FILE_REJECTED"))
      return
    }

    setError("")
    setFile(f)

    if (f.type.startsWith("image/")) {
      const url = URL.createObjectURL(f)
      setPreviewUrl(url)
      const img = new Image()
      img.onload = () => {
        const ratio = img.width / img.height || 1
        setAspect(ratio)
        setHeight(clamp(+(width / ratio).toFixed(2), limits.min, limits.max))
      }
      img.src = url
    } else {
      setPreviewUrl("")
    }
  }

  // `signedIn` covers the moment after login, before `loggedIn` refreshes.
  function submit(signedIn = loggedIn) {
    if (!file) {
      return setError(errorText(dict, "NEED_FILE"))
    }

    if (!product || !quote?.ok) {
      return setError(errorText(dict, quote?.code))
    }

    if (!signedIn) {
      return setLoginOpen(true)
    }

    startTransition(async () => {
      setError("")
      const up = await getArtworkUploadUrl({
        filename: file.name,
        mime_type: file.type,
        size: file.size,
      })

      if (!up.ok) {
        return setError(errorText(dict, up.code))
      }

      const put = await fetch(up.url, {
        method: "PUT",
        headers: { "Content-Type": file.type },
        body: file,
      }).catch(() => null)

      if (!put?.ok) {
        return setError(errorText(dict, "UPLOAD_FAILED"))
      }

      const res = await submitCustomSticker({
        countryCode,
        variant_id: product.variantId,
        width_in: width,
        height_in: height,
        quantity,
        artwork_key: up.key,
        artwork_filename: file.name,
        options: selected,
      })

      if (!res.ok) {
        return setError(errorText(dict, res.code))
      }

      router.push(`/${lang}/cart`)
    })
  }

  if (!products.length) {
    return <p className="text-ui-fg-subtle">{dict["custom.noProducts"]}</p>
  }

  const input =
    "w-full rounded-md border border-ui-border-base bg-white px-3 py-2 text-base-regular"
  const label = "block mt-4 mb-1 text-base-semi"

  return (
    <div className="grid grid-cols-1 small:grid-cols-2 gap-8">
      <div
        className="min-h-[260px] rounded-large bg-[var(--rk-navy)] grid place-items-center p-4 overflow-hidden"
        aria-live="polite"
      >
        {previewUrl ? (
          // Preview width follows the chosen size so resizing is visible.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={previewUrl}
            alt=""
            style={{ width: `${Math.min(100, width * 8 + 20)}%` }}
            className="rounded-base"
          />
        ) : (
          <span className="text-white/70 text-center">{dict["custom.preview"]}</span>
        )}
      </div>

      <div>
        <h1 className="text-2xl-semi">{dict["custom.title"]}</h1>
        <p className="text-ui-fg-subtle mt-2">{dict["custom.intro"]}</p>

        <label htmlFor="rk-type" className={label}>
          {dict["custom.type"]}
        </label>
        <select
          id="rk-type"
          className={input}
          value={handle}
          onChange={(e) => setHandle(e.target.value)}
        >
          {products.map((p) => (
            <option key={p.handle} value={p.handle}>
              {p.title}
            </option>
          ))}
        </select>

        {catalog &&
          (["shape", "cut", "finish", "backing"] as OptionKind[]).map((kind) => {
            const list = catalog.options[kind]

            if (!list.length) {
              return null
            }

            return (
              <div key={kind} role="radiogroup" aria-labelledby={`rk-opt-${kind}`}>
                <span id={`rk-opt-${kind}`} className={label}>
                  {dict[`custom.opt.${kind}` as keyof Dictionary]}
                </span>
                <div className="flex flex-wrap gap-2">
                  {list.map((o) => {
                    const on = selected[kind] === o.code

                    return (
                      <button
                        key={o.code}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        onClick={() => setSelected({ ...selected, [kind]: o.code })}
                        className={
                          "rounded-full border px-4 py-1.5 text-base-regular " +
                          (on
                            ? "border-[var(--rk-navy)] bg-[var(--rk-navy)] text-white"
                            : "border-ui-border-base bg-white")
                        }
                      >
                        {locale === "bn" ? o.label_bn : o.label_en}
                        {o.surcharge_pct > 0 && ` +${formatNumber(locale, o.surcharge_pct)}%`}
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}

        <label htmlFor="rk-file" className={label}>
          {dict["custom.upload"]}
        </label>
        <input
          id="rk-file"
          type="file"
          className={input}
          accept={limits.mimeTypes.join(",")}
          onChange={(e) => onFile(e.target.files?.[0])}
        />
        <p className="text-small-regular text-ui-fg-subtle mt-1">
          {format(dict["custom.maxSize"], { mb: formatNumber(locale, limits.maxMb) })}
        </p>

        <p className="text-small-regular text-ui-fg-subtle mt-4">
          {format(dict["custom.sizeRange"], {
            min: formatNumber(locale, limits.min),
            max: formatNumber(locale, limits.max),
          })}
        </p>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="rk-w" className={label}>
              {dict["custom.width"]}
            </label>
            <input
              id="rk-w"
              type="number"
              inputMode="decimal"
              className={input}
              min={limits.min}
              max={limits.max}
              step={0.25}
              value={width}
              onChange={(e) => setW(+e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="rk-h" className={label}>
              {dict["custom.height"]}
            </label>
            <input
              id="rk-h"
              type="number"
              inputMode="decimal"
              className={input}
              min={limits.min}
              max={limits.max}
              step={0.25}
              value={height}
              onChange={(e) => setH(+e.target.value)}
            />
          </div>
        </div>
        <input
          type="range"
          aria-label={dict["custom.width"]}
          className="w-full mt-3 accent-[var(--rk-yellow)]"
          min={limits.min}
          max={limits.max}
          step={0.25}
          value={width}
          onChange={(e) => setW(+e.target.value)}
        />
        <label className="flex items-center gap-2 mt-2">
          <input
            type="checkbox"
            checked={lock}
            onChange={(e) => setLock(e.target.checked)}
          />
          {dict["custom.lock"]}
        </label>

        <div role="radiogroup" aria-labelledby="rk-qty-label">
          <span id="rk-qty-label" className={label}>
            {dict["custom.quantity"]}
          </span>
          <ul className="overflow-hidden rounded-md border border-ui-border-base bg-white">
            {rows.map((r) => {
              const on = !customQty && quantity === r.quantity

              return (
                <li key={r.quantity}>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => {
                      setCustomQty(false)
                      setQuantity(r.quantity)
                    }}
                    className={
                      "flex w-full items-center gap-3 border-b border-ui-border-base px-3 py-2 text-left last:border-b-0 " +
                      (on ? "bg-[#fff3c8] font-semibold" : "hover:bg-[var(--rk-paper)]")
                    }
                  >
                    <span className="w-16">{formatNumber(locale, r.quantity)}</span>
                    {r.discount_pct > 0 && (
                      <span className="rounded-full bg-[var(--rk-yellow)] px-2 text-small-semi text-[var(--rk-navy)]">
                        −{formatNumber(locale, r.discount_pct)}%
                      </span>
                    )}
                    <span className="ml-auto">{money(r.total, 0)}</span>
                    <span className="w-24 text-right text-small-regular text-emerald-700">
                      {money(r.unit_price, 2)} {dict["custom.each"]}
                    </span>
                  </button>
                </li>
              )
            })}
            <li>
              <button
                type="button"
                role="radio"
                aria-checked={customQty}
                onClick={() => setCustomQty(true)}
                className={
                  "w-full px-3 py-2 text-left " +
                  (customQty ? "bg-[#fff3c8] font-semibold" : "hover:bg-[var(--rk-paper)]")
                }
              >
                {dict["custom.customQty"]}
              </button>
              {customQty && (
                <div className="px-3 pb-3">
                  <input
                    type="number"
                    inputMode="numeric"
                    aria-label={dict["custom.customQty"]}
                    className={input}
                    min={1}
                    value={quantity}
                    onChange={(e) =>
                      setQuantity(Math.max(1, Math.floor(+e.target.value || 1)))
                    }
                  />
                </div>
              )}
            </li>
          </ul>
        </div>

        <div className="mt-5 flex items-center justify-between rounded-md border border-ui-border-base bg-white px-3 py-3">
          <span className="text-small-regular text-ui-fg-subtle">
            {formatNumber(locale, width)}″ × {formatNumber(locale, height)}″ ·{" "}
            {formatNumber(locale, quantity)} {dict["custom.pcs"]}
          </span>
          <span className="text-large-semi">{quote?.ok ? money(quote.total, 0) : "—"}</span>
        </div>

        <p className="mt-3">
          {dict["custom.area"]}: <b>{formatNumber(locale, area)}</b>{" "}
          {dict["custom.sqin"]} · {formatNumber(locale, width)}″ ×{" "}
          {formatNumber(locale, height)}″
        </p>
        <div className="mt-1 min-h-[4.5rem]" aria-live="polite">
          {quote?.ok ? (
            <>
              <p className="text-small-regular text-ui-fg-subtle">
                {dict["custom.rate"]}: {money(quote.rate_per_sq_in, 2)} {dict["custom.perSqIn"]}
                {" · "}
                {dict["custom.subtotal"]}: {money(quote.subtotal, 0)}
                {quote.surcharge_pct > 0 &&
                  ` · ${dict["custom.surcharge"]}: +${formatNumber(locale, quote.surcharge_pct)}%`}
                {quote.discount_pct > 0 &&
                  ` · ${dict["custom.discount"]}: ${formatNumber(locale, quote.discount_pct)}%`}
              </p>
              <p>
                {dict["custom.total"]}:{" "}
                <span className="text-2xl-semi">{money(quote.total, 0)}</span>
              </p>
            </>
          ) : quote ? (
            <span className="text-rose-600">{errorText(dict, quote.code)}</span>
          ) : null}
        </div>

        {pricing && pricing.tiers.length > 0 && (
          <div className="mt-3 rounded-md bg-[var(--rk-paper)] p-3 text-small-regular">
            <b>{dict["custom.tiers"]}</b>
            <ul className="mt-1 grid grid-cols-2 gap-x-4">
              {pricing.tiers.map((t) => (
                <li key={t.min_qty} className="flex justify-between">
                  <span>
                    {format(
                      dict[t.max_qty === null ? "custom.tierOpen" : "custom.tierRange"],
                      {
                        from: formatNumber(locale, t.min_qty),
                        to: formatNumber(locale, t.max_qty ?? 0),
                      }
                    )}
                  </span>
                  <b>{formatNumber(locale, t.discount_pct)}%</b>
                </li>
              ))}
            </ul>
          </div>
        )}

        {error && (
          <p role="alert" className="text-rose-600 mt-2">
            {error}
          </p>
        )}

        <p className="mt-4 text-small-regular text-ui-fg-subtle">{dict["custom.proofNote"]}</p>

        <button
          type="button"
          onClick={() => submit()}
          disabled={pending || !quote?.ok}
          className="mt-4 rounded-rounded bg-[var(--rk-yellow)] px-5 py-3 font-semibold text-[var(--rk-navy)] disabled:opacity-50"
        >
          {pending ? dict["custom.submitting"] : dict["custom.submit"]}
        </button>

        {loginOpen && (
          <LoginModal
            dict={dict}
            providers={socialProviders}
            onClose={() => setLoginOpen(false)}
            onSuccess={() => {
              setLoginOpen(false)
              router.refresh()
              submit(true)
            }}
          />
        )}
      </div>
    </div>
  )
}
