import { sdk } from "./client"

export type DiscountTier = {
  min_qty: number
  max_qty: number | null
  discount_pct: number
}

export type PricingRule = {
  id: string
  category_id: string | null
  rate_per_sq_in: number | null
  tiers: DiscountTier[] | null
  created_at?: string
  updated_at?: string
}

export type UpsertPricingRuleBody = {
  category_id: string | null
  rate_per_sq_in: number | null
  tiers: DiscountTier[] | null
}

export const PRICING_QUERY_KEY = ["sticker-pricing"] as const

export async function listPricingRules(): Promise<PricingRule[]> {
  const res = await sdk.client.fetch<{ rules: PricingRule[] }>(
    "/admin/sticker-pricing"
  )
  return res.rules ?? []
}

export async function upsertPricingRule(
  body: UpsertPricingRuleBody
): Promise<PricingRule> {
  const res = await sdk.client.fetch<{ rule: PricingRule }>(
    "/admin/sticker-pricing",
    { method: "PUT", body }
  )
  return res.rule
}

export async function deletePricingRule(id: string): Promise<void> {
  await sdk.client.fetch(`/admin/sticker-pricing/${id}`, { method: "DELETE" })
}

export type TierErrorCode = "INVALID_RANGE" | "OVERLAP" | "GAP"

export function validateTiers(tiers: DiscountTier[]): TierErrorCode | null {
  if (!tiers.length) {
    return "INVALID_RANGE"
  }

  const sorted = [...tiers].sort((a, b) => a.min_qty - b.min_qty)

  for (let i = 0; i < sorted.length; i++) {
    const t = sorted[i]
    const last = i === sorted.length - 1

    if (
      !Number.isInteger(t.min_qty) ||
      t.min_qty < 1 ||
      !(t.discount_pct >= 0 && t.discount_pct <= 100) ||
      (t.max_qty === null) !== last ||
      (t.max_qty !== null && t.max_qty < t.min_qty)
    ) {
      return "INVALID_RANGE"
    }

    if (i === 0 && t.min_qty !== 1) {
      return "GAP"
    }

    if (i > 0) {
      const prevMax = sorted[i - 1].max_qty as number

      if (t.min_qty <= prevMax) {
        return "OVERLAP"
      }

      if (t.min_qty !== prevMax + 1) {
        return "GAP"
      }
    }
  }

  return null
}

export const TIER_ERROR_MESSAGE: Record<TierErrorCode, string> = {
  INVALID_RANGE:
    "Each tier needs valid quantities and a discount between 0 and 100, and only the final tier can be open-ended.",
  OVERLAP:
    "Tiers overlap. Each next tier must start after the previous upper bound.",
  GAP: "Tiers must be contiguous: start at quantity 1 and each next tier begins at the previous maximum plus one.",
}

const FRIENDLY_ERRORS: Record<string, string> = {
  INVALID_RATE: "Rate must be a positive number.",
  GLOBAL_INCOMPLETE:
    "The global rule needs both a rate per square inch and discount tiers.",
  EMPTY_OVERRIDE:
    "An override must set a custom rate or custom tiers. To use global pricing again, remove the override.",
  CANNOT_DELETE_GLOBAL: "The global rule cannot be deleted.",
  INVALID_RANGE: TIER_ERROR_MESSAGE.INVALID_RANGE,
  OVERLAP: TIER_ERROR_MESSAGE.OVERLAP,
  GAP: TIER_ERROR_MESSAGE.GAP,
}

export function errorMessage(e: unknown): string {
  const err = e as {
    message?: string
    response?: { data?: { message?: string } }
    body?: { message?: string }
  }

  const raw =
    err?.response?.data?.message ||
    err?.body?.message ||
    err?.message ||
    "Something went wrong. Please try again."

  for (const [code, msg] of Object.entries(FRIENDLY_ERRORS)) {
    if (raw.includes(code)) {
      return msg
    }
  }

  return raw
}
