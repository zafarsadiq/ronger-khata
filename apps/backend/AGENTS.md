# AGENTS.md (apps/backend): custom stickers and proof workflow

Project-specific rules for the print-on-demand sticker store. The repo-level `AGENTS.md` (structure, commands, code style, off-limits paths) still applies. Requirements live in `docs/requirements.md`.

## What was added

| Area | Location |
| --- | --- |
| Data models + service | `src/modules/sticker/` (`pricing_rule`, `sticker_option`, `proof_request`, `proof`, `proof_message`, `sticker_audit_log`) |
| Pricing math (pure, unit-tested) | `src/lib/pricing.ts` (+ `pricing-rules.ts` loader), tests in `src/lib/__tests__/` |
| Env-driven limits | `src/lib/sticker-config.ts` |
| Workflows and steps | `src/workflows/` (`add-custom-sticker-to-cart`, `complete-custom-cart`, `upload-proof`, `submit-proof-feedback`, `approve-proof`, `reply-to-proof`, `quote-sticker`, `quote-quantity-prices`, `get-sticker-pricing`, `upload-file`, `upsert-pricing-rule`, `delete-pricing-rule`, `replace-sticker-options`, `ensure-custom-order-payment-collection`, `create-custom-order-payment-session`, `update-custom-order-payment-session`, `pay-custom-order`, `mark-custom-order-paid`) |
| Paid checkout gate (Custom Carts rejected) | `src/workflows/hooks/complete-cart-validate.ts` + `src/api/middlewares.ts` |
| Custom order state helpers (pure, unit-tested) | `src/lib/custom-order.ts` (+ `custom-order-data.ts`), tests in `src/lib/__tests__/` |
| Custom item lock | `src/workflows/hooks/update-line-item-validate.ts` |
| Store API | `src/api/store/custom-stickers/*`, `src/api/store/proofs/*`, `src/api/store/custom-orders/*` |
| Admin API | `src/api/admin/proofs/*`, `src/api/admin/sticker-pricing`, `src/api/admin/sticker-options` |
| Notifications | `src/subscribers/sticker-proof-notifications.ts`, `src/subscribers/sticker-order-status-notifications.ts` |
| Order link safety net | `src/subscribers/sticker-order-placed.ts` |
| Payment capture subscriber | `src/subscribers/sticker-payment-captured.ts` |
| Catalog seeder (region, categories, tags, products, pricing, attributes) | `src/scripts/seed-sticker-catalog.ts` |

## Business rules (do not break)

1. Catalog model: sticker TYPES are Medusa product categories (seeded: `printed-vinyl`, `holographic`, `glitter`, `clear`, `sticker-sheets`, `bumper`, `magnets`), each with ONE custom product (`metadata.custom_sticker = true`, handle = category handle, one variant). Shape, cut style, finish and backing are OPTIONS (`sticker_option` rows), not products. Do not create one product per shape or cut. Each category can override the pricing rule and the choices of any option kind. Storefront URLs: `/custom?type=<handle>` picks the type, `?shape=`, `?cut=`, `?finish=`, `?backing=` preselect options.
2. Price = `area (bounding box, sq in) x rate per sq in x quantity`, less the quantity discount, rounded by `STICKER_PRICE_ROUND_TO`. Discount tiers are by quantity and a higher tier means a higher discount (example: 1-100 0%, 101-300 10%, 301-500 20%, 501+ 30%). Tiers must start at 1, be contiguous and end open-ended (`validateDiscountTiers`). There is ONE global rule (`category_id = null`) plus optional per-category overrides; an override replaces the rate and/or the tiers (null means inherit the global value). With no rate anywhere the code is `NO_RATE`; never guess a price. Option surcharges (for example split backing +10%) are added before the quantity discount: `area x rate x qty x (1 + surcharge%) x (1 - discount%)`. Options are validated against what the product offers (`BAD_OPTION`); omitted kinds get their default. The price is computed on the server and passed to `addToCartWorkflow` as `unit_price`. The client never sends a price. The chosen options are stored on the proof request and in the line item metadata. The quantity picker's rows (total and per-sticker price for each preset quantity) come from `POST /store/custom-stickers/quantity-prices`; the presets are `STICKER_QUANTITY_PRESETS`.
3. Adding a custom item to the cart (the customer's "Add to cart" button) runs `addCustomStickerToCartWorkflow`: it creates a `proof_request` (state "awaiting proof" is derived: no proof yet) and adds the line item with `metadata.custom = true` and `metadata.proof_request_id`.
4. Any cart containing a Custom Sticker completes through the deferred checkout path (`completeCustomCartWorkflow`, `POST /store/custom-stickers/complete-cart`), which needs no payment collection or payment session. The resulting order stays unpaid and stores `metadata.custom_order_state` (`awaiting_proof`, or `awaiting_payment` when every custom item's latest proof is already approved); orders without Custom Stickers carry no custom state. The standard paid `completeCartWorkflow` rejects Custom Carts with `CUSTOM_CART_REQUIRES_DEFERRED_CHECKOUT` so payment can never bypass the proof-first lifecycle. Proof approval still gates payment on the order later; only the latest proof version can be approved, and uploading a new version marks older ones `superseded`. Do not weaken these rules; UI checks are only hints.
4a. Proof Approval of the last outstanding custom item moves the linked order from `awaiting_proof` to `awaiting_payment` and emits `order.custom_status_changed` (`completeCustomCartWorkflow` emits it when the order is created already in `awaiting_payment`). Approving while the item is still in a cart changes no order, and approving one of several items leaves the order in `awaiting_proof`. Entering `awaiting_payment` sends email and SMS through `sticker-order-status-notifications.ts` (template `order-awaiting-payment-<locale>`, link to `/account/orders/details/<order_id>`); repeats are suppressed by the state guard and the notification `idempotency_key`. A Proof Revision (`uploadProofWorkflow`) returns an `awaiting_payment` order to `awaiting_proof`; uploading or revising a proof while the order is `paid` is rejected with `PROOF_UPLOAD_BLOCKED_ORDER_PAID`. Status transitions write a `status_changed` audit row on the `order` entity, separate from `order_placed` and `paid`.
4b. Paying an existing order: only the owning customer can call `POST /store/custom-orders/:id/payment-collection` (ensure full-total collection), `POST /store/custom-orders/:id/payment-sessions` (region provider), `POST /store/custom-orders/:id/payment-sessions/:session_id` (`client_data`) and `POST /store/custom-orders/:id/pay` (authorize + capture). A foreign order is `ORDER_NOT_FOUND`; the order must be `awaiting_payment` (`ORDER_NOT_AWAITING_PAYMENT`) with every latest proof approved (`PROOFS_NOT_APPROVED`); provider IDs pass through unchanged and must be enabled in the order's region (`PROVIDER_NOT_ENABLED`); a session that is not the order's is `PAYMENT_SESSION_NOT_FOUND`. Capture records order transactions, sets `metadata.custom_order_state = "paid"`, writes the `paid` audit row on the order and emits `order.custom_status_changed` (`state: "paid"`, `previous_state: "awaiting_payment"`). Explicit capture, auto-capture and webhook/admin captures all converge on `markCustomOrderPaidWorkflow` idempotently.
5. Custom line items cannot be edited in the cart (hook on `updateLineItemInCartWorkflow`). Deleting is allowed.
6. Customers reach only their own data: every `/store/proofs/*` action loads the proof through `load-owned-latest-proof`, and a foreign proof looks like "not found".
7. Files are private. Storage keys never leave the backend; responses carry short-lived presigned URLs (`src/lib/proof-view.ts`). Artwork keys are scoped as `artwork/<customer_id>/...` and checked on submit. Type and size are validated in `upload-file` (server side). With no S3 config, the local file provider stores uploads under `apps/backend/static` (dev only).
8. Every submit, proof upload, feedback, reply, approval, order placement (`order_placed`) and payment (`paid`) writes a `sticker_audit_log` row. Order placement and payment are separate audit events: an unpaid Custom Order is never recorded as paid.
9. Proof conversation (`proof_message`) is operational. Public product reviews are a separate feature; never reuse these tables.
10. Error codes (`NO_TIER`, `BAD_SIZE`, `FILE_REJECTED`, `CUSTOM_CART_REQUIRES_DEFERRED_CHECKOUT`, `CUSTOM_CART_REQUIRED`, `PROOF_UPLOAD_BLOCKED_ORDER_PAID`, `ORDER_NOT_FOUND`, `ORDER_NOT_AWAITING_PAYMENT`, `PROOFS_NOT_APPROVED`, `PROVIDER_NOT_ENABLED`, `PAYMENT_SESSION_NOT_FOUND`, ...) are thrown as `MedusaError` messages. The storefront maps them to translated text, so keep them stable and add a key to both dictionaries when adding one.

## Commands specific to this feature

```bash
cd apps/backend
npm exec medusa db:generate sticker      # REQUIRED once after pulling: creates the migration
npm exec medusa db:migrate
npm exec medusa exec ./src/scripts/seed-sticker-catalog.ts   # idempotent; example rates, prices and names, replace with owner values
npm run test:unit
```

Never rewrite an existing migration in `src/modules/sticker/migrations/` once it has run; add a new one.

## Setup checklist

- Uploads use the local file provider by default (files land in `apps/backend/static`). For production set the `S3_*` variables (see `.env.template`).
- Run the catalog seeder (after `db:migrate` and the starter's initial data seed). It creates: BDT as the default currency, a Bangladesh region and tax region; the seven sticker-type categories plus a "Ready-made stickers" category with Animals, Nature, Space, Food and drink, Fun; tags; one custom product per type (handle equal to the category handle, `metadata.custom_sticker = true`, placeholder price of 1 BDT because the real price is computed at add-to-cart time); eight ready-made products with a Size option and tags; the global pricing rule; the global shape, cut, finish and backing options; and the category option overrides (holographic and glitter are gloss only, clear has no split-back). Re-running skips what exists. It does not create shipping options for Bangladesh (add a service zone and shipping options in Admin) or product images.
- Change choices per kind with `PUT /admin/sticker-options` (global, or with `category_id`; an empty list removes an override). Set the global rule with `PUT /admin/sticker-pricing`; override a category with the same call plus `category_id`; remove an override with `DELETE /admin/sticker-pricing/:id`. Add the `bn` and `en` locales under Store settings (codes exactly `bn` and `en`, because the URL language is sent as the locale).
- Notification providers for email and SMS are not wired. The subscriber logs a warning when no provider exists for a channel.

## Open decisions (defaults chosen, confirm with the owner)

Pricing follows the owner's later decision: rate per square inch with quantity-based discount tiers (not area-range tiers). Discount tiers are by quantity of stickers (a switch to total area would be a one-line change in `discountFor`). Defaults: sizes 1 to 12 in, bounding-box area for die-cut, no minimum price, no quantity discounts, mixed carts check out as one Custom Order, no edit or cancel while awaiting proof, reviews not built yet.

## Not built yet

Admin dashboard widgets and pages for the proof queue and the pricing editor (the APIs are ready), email and SMS templates and providers, public reviews and testimonials, production status tracking after payment, translated product content.
