<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Custom stickers, proofs and languages

Project-specific rules. The managed Next.js blocks above are written by `next dev`; leave them alone.

- Custom order UI: `src/modules/custom-stickers/components/configurator.tsx` (route `/custom`). Proof review: `src/modules/account/components/proof-review` (route `/account/proofs`). Server calls live in `src/lib/data/custom-stickers.ts` and `src/lib/data/proofs.ts`.
- Signed-out visitors get `components/login-modal.tsx` on "Add to cart" (email, Google, Facebook). Social sign-in runs in a popup through `src/app/auth/[provider]` so the chosen file survives. Setup: `docs/social-login.md`.
- The displayed price always comes from `POST /store/custom-stickers/quote` (rate per sq in x area x quantity, less the bulk discount). The discount table comes from `GET /store/custom-stickers/pricing`. Never compute or send a price from the browser.
- The custom button is "Add to cart" (never "Submit for proof"). Adding creates the proof request and sends the customer to the cart. A cart containing any Custom Sticker checks out without payment and creates an order in Awaiting Proof (or Awaiting Payment if every custom item's latest proof is already approved); the customer reviews proofs and pays the existing order from the order page once proofs are approved. Custom products are found by `metadata.custom_sticker`. The quantity control is a priced list (preset quantities with total and per-sticker price, discount badge, plus a "Custom quantity" row); all prices come from the server. Shape, cut, finish and backing selectors come from `GET /store/custom-stickers/pricing` (options per product); never hard-code them. Option labels come from the backend in both languages.
- The hero slogan and offer text in the dictionaries are copy, not live prices; update them when the global rate or tiers change. "2 days" in the slogan means printing time after proof approval (as in the FAQ); keep the two in sync.
- Carts with a Custom Sticker (including Mixed Carts) use the deferred custom-order completion (`POST /store/custom-stickers/complete-cart`, called by `placeCustomOrder` in `lib/data/cart.ts`). The standard paid complete-cart path rejects them in the backend hook.
- Languages: Bangla and English. All new UI text goes in `src/lib/i18n/en.ts` and `bn.ts` with identical keys (`Dictionary` type enforces it). Server components call `getDictionary()` and pass `dict` to client components. Use `formatNumber` and `convertToLocale` with `intlLocale(locale)` so Bangla shows Bangla digits.
- Locale order: saved `_medusa_locale` cookie, then country header (`x-vercel-ip-country` or `cf-ipcountry` equal to `BD` gives `bn`), then `en` (`src/lib/util/default-locale.ts`, used by `getLocale`). A saved cookie is never overridden by location.
- Bangla layout: keep `overflow-wrap:anywhere`, no fixed-height text boxes, line height at least 1.5. The font is Hind Siliguri through `next/font` (`--font-hind`).
- Brand tokens live in `src/styles/globals.css` (`--rk-navy`, `--rk-yellow`, `--rk-paper`). Keep this navy, yellow and cream palette for the UI chrome. Layout reference is the supplied VinylStatus-style screenshot (hero with floating stickers, trust strip, pastel type tiles, banner band, materials band, 4 steps, reviews band, guarantee box, FAQ, CTA, dark footer). Colour prototype: `docs/design-prototype.html`. Do not copy VinylStatus branding, text or assets.
- Sticker artwork is original inline SVG in `src/modules/home/components/sticker-art` (12 full-colour stickers with a white die-cut border, optional `finish="holo" | "sparkle"`). Add new artwork there rather than importing images. Sticker art may use any colour; the surrounding UI stays navy, yellow and cream.
- Home sections live in `src/modules/home/components/sections`; headings use the `rk-display` class (condensed uppercase for English, Hind Siliguri for Bangla).
- Pages that show translated text must not be `force-static`: the language comes from a cookie and request headers.
- Optional env (server side, defaults match the backend): `STICKER_MIN_SIZE_IN`, `STICKER_MAX_SIZE_IN`, `STICKER_UPLOAD_MAX_MB`, `STICKER_UPLOAD_MIME_TYPES`.
- Starter pages (account, checkout, cart, footer) still have English-only strings. Translating them and rebranding the home page and footer are open tasks.

## URLs and region

- The first URL segment is the language, `bn` or `en` (routes live under `src/app/[lang]`). There is no country code in URLs. The store sells in one region (Bangladesh, BDT); its country code is the constant `DEFAULT_COUNTRY_CODE` in `src/lib/util/lang.ts` (env `NEXT_PUBLIC_DEFAULT_REGION`, default `bd`). Data-layer functions still take a `countryCode` argument; pages pass `DEFAULT_COUNTRY_CODE`, never a URL value.
- Build links with `LocalizedClientLink` or `/${lang}/...`. Do not put a region or country in a path.
- `src/middleware.ts` redirects a URL without a language to `/bn` or `/en`: saved `_medusa_locale` cookie, then country header (`BD` gives `bn`), then `en`. It also passes the URL language to server code in the `x-rk-lang` header, which `getLocale()` reads first. A language in the URL wins over the cookie for that page view but does not change the cookie; only the visible `EN | বাংলা` switch (`modules/layout/components/lang-switch`) saves a choice.
- Machine endpoints (UCP, llms.txt, sitemap) link to `/en`; the sitemap and hreflang list both languages.
