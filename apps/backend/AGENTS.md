# AGENTS.md (apps/backend): custom stickers and proof workflow

Project-specific rules for the print-on-demand sticker store. The repo-level `AGENTS.md` (structure, commands, code style, off-limits paths) still applies. Requirements live in `docs/requirements.md`.

## What was added

| Area | Location |
| --- | --- |
| Data models + service | `src/modules/sticker/` (`pricing_tier`, `proof_request`, `proof`, `proof_message`, `sticker_audit_log`) |
| Pricing math (pure, unit-tested) | `src/lib/pricing.ts`, tests in `src/lib/__tests__/` |
| Env-driven limits | `src/lib/sticker-config.ts` |
| Workflows and steps | `src/workflows/` (`add-custom-sticker-to-cart`, `upload-proof`, `submit-proof-feedback`, `approve-proof`, `reply-to-proof`, `quote-sticker`, `create-upload-url`, `replace-pricing-tiers`) |
| Checkout gate | `src/workflows/hooks/complete-cart-validate.ts` |
| Custom item lock | `src/workflows/hooks/update-line-item-validate.ts` |
| Store API | `src/api/store/custom-stickers/*`, `src/api/store/proofs/*` |
| Admin API | `src/api/admin/proofs/*`, `src/api/admin/sticker-pricing-tiers` |
| Notifications | `src/subscribers/sticker-proof-notifications.ts` |
| Order link after payment | `src/subscribers/sticker-order-placed.ts` |
| Placeholder tiers | `src/scripts/seed-sticker-tiers.ts` |

## Business rules (do not break)

1. A custom product is a normal Medusa product with `metadata.custom_type` (for example `die-cut`). That string selects the pricing tiers.
2. Price = the tier whose `[min_area, max_area)` contains `width x height` (bounding box, square inches), times quantity, rounded by `STICKER_PRICE_ROUND_TO`. No matching tier returns the code `NO_TIER`; never guess a price. The price is computed on the server and passed to `addToCartWorkflow` as `unit_price`. The client never sends a price.
3. Submitting a custom item runs `addCustomStickerToCartWorkflow`: it creates a `proof_request` (state "awaiting proof" is derived: no proof yet) and adds the line item with `metadata.custom = true` and `metadata.proof_request_id`.
4. Checkout is blocked server-side by the `completeCartWorkflow` `validate` hook until the LATEST proof of every custom line item is `approved`. Uploading a new version marks older ones `superseded`, so an old approval can never unlock checkout. Do not weaken this hook; UI checks are only hints.
5. Custom line items cannot be edited in the cart (hook on `updateLineItemInCartWorkflow`). Deleting is allowed.
6. Customers reach only their own data: every `/store/proofs/*` action loads the proof through `load-owned-latest-proof`, and a foreign proof looks like "not found".
7. Files are private. Storage keys never leave the backend; responses carry short-lived presigned URLs (`src/lib/proof-view.ts`). Artwork keys are scoped as `artwork/<customer_id>/...` and checked on submit. Type and size are validated in `create-upload-url` (server side).
8. Every submit, proof upload, feedback, reply, approval and payment link writes a `sticker_audit_log` row (`write-audit-log` step).
9. Proof conversation (`proof_message`) is operational. Public product reviews are a separate feature; never reuse these tables.
10. Error codes (`NO_TIER`, `BAD_SIZE`, `FILE_REJECTED`, `PROOF_NOT_APPROVED`, ...) are thrown as `MedusaError` messages. The storefront maps them to translated text, so keep them stable and add a key to both dictionaries when adding one.

## Commands specific to this feature

```bash
cd apps/backend
npm exec medusa db:generate sticker      # REQUIRED once after pulling: creates the migration
npm exec medusa db:migrate
npm exec medusa exec ./src/scripts/seed-sticker-tiers.ts   # placeholder tiers, replace with owner values
npm run test:unit
```

Never rewrite an existing migration in `src/modules/sticker/migrations/` once it has run; add a new one.

## Setup checklist

- Set the `S3_*` variables (see `.env.template`). The local file provider cannot issue presigned upload URLs, so custom uploads need S3 or MinIO. Add a bucket CORS rule allowing `PUT` from the storefront origin.
- In Admin: create one product per custom type, set `metadata.custom_type`, give it a variant and a BDT price (the real price replaces it at add-to-cart time). Add the `bn` and `en` locales under Store settings.
- Notification providers for email and SMS are not wired. The subscriber logs a warning when no provider exists for a channel.

## Open decisions (defaults chosen, confirm with the owner)

Requirements section 5 describes tiers while sections 8 and 14 mention a per-square-inch rate; tiers were implemented. Defaults: sizes 1 to 12 in, bounding-box area for die-cut, no minimum price, no quantity discounts, whole cart blocked in mixed carts, no edit or cancel while awaiting proof, reviews not built yet.

## Not built yet

Admin dashboard widgets and pages for the proof queue and tier editor (the APIs are ready), email and SMS templates and providers, public reviews and testimonials, production status tracking after payment, translated product content, integration tests for the HTTP routes.
