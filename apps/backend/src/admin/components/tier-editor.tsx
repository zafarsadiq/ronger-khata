import { useState } from "react"
import { Button, Input, Label, Text } from "@medusajs/ui"
import {
  TIER_ERROR_MESSAGE,
  validateTiers,
  type DiscountTier,
} from "../lib/pricing"

type TierEditorProps = {
  tiers: DiscountTier[]
  onChange: (tiers: DiscountTier[]) => void
}

function recomputeMins(tiers: DiscountTier[]): DiscountTier[] {
  const next = tiers.map((t) => ({ ...t }))

  if (next.length) {
    next[0].min_qty = 1
  }

  for (let i = 1; i < next.length; i++) {
    const prevMax = next[i - 1].max_qty

    if (typeof prevMax === "number" && Number.isFinite(prevMax)) {
      next[i].min_qty = prevMax + 1
    }
  }

  return next
}

function setMax(
  tiers: DiscountTier[],
  index: number,
  value: number
): DiscountTier[] {
  const next = tiers.map((t) => ({ ...t }))
  next[index].max_qty = value
  return recomputeMins(next)
}

function setDiscount(
  tiers: DiscountTier[],
  index: number,
  value: number
): DiscountTier[] {
  const next = tiers.map((t) => ({ ...t }))
  next[index].discount_pct = value
  return next
}

function addBreak(
  tiers: DiscountTier[],
  threshold: number
): { tiers?: DiscountTier[]; error?: string } {
  if (!tiers.length) {
    return { error: "Add a tier first." }
  }

  const last = tiers[tiers.length - 1]

  if (!Number.isInteger(threshold) || threshold <= last.min_qty) {
    return {
      error: `The new tier start must be a whole number greater than ${last.min_qty}.`,
    }
  }

  const next = tiers.map((t) => ({ ...t }))
  next[next.length - 1].max_qty = threshold - 1
  next.push({ min_qty: threshold, max_qty: null, discount_pct: 0 })

  return { tiers: recomputeMins(next) }
}

function removeTier(tiers: DiscountTier[], index: number): DiscountTier[] {
  let next = tiers.map((t) => ({ ...t }))

  if (index === next.length - 1) {
    next.splice(index, 1)

    if (next.length) {
      next[next.length - 1].max_qty = null
    }
  } else {
    if (index > 0) {
      next[index - 1].max_qty = next[index].max_qty
    }

    next.splice(index, 1)
  }

  next = recomputeMins(next)
  return next
}

export function TierEditor({ tiers, onChange }: TierEditorProps) {
  const [threshold, setThreshold] = useState("")
  const [breakError, setBreakError] = useState<string | null>(null)

  const validationCode = validateTiers(tiers)
  const isLast = (index: number) => index === tiers.length - 1

  const handleAddBreak = () => {
    setBreakError(null)
    const result = addBreak(tiers, Number(threshold))

    if (result.error || !result.tiers) {
      setBreakError(result.error ?? "Could not add tier.")
      return
    }

    onChange(result.tiers)
    setThreshold("")
  }

  return (
    <div className="flex flex-col gap-y-3">
      <div className="grid grid-cols-[1fr_1fr_1fr_auto] items-end gap-2">
        <Text size="small" weight="plus">
          From qty
        </Text>
        <Text size="small" weight="plus">
          To qty
        </Text>
        <Text size="small" weight="plus">
          Discount %
        </Text>
        <span />
      </div>

      {tiers.map((tier, index) => (
        <div
          key={index}
          className="grid grid-cols-[1fr_1fr_1fr_auto] items-center gap-2"
        >
          <Input disabled value={tier.min_qty} />

          {isLast(index) && tier.max_qty === null ? (
            <Text size="small" className="text-ui-fg-subtle">
              and up
            </Text>
          ) : (
            <Input
              type="number"
              min={tier.min_qty}
              value={tier.max_qty ?? ""}
              onChange={(e) => {
                if (e.target.value === "") {
                  return
                }
                const n = Number(e.target.value)
                if (Number.isFinite(n)) {
                  onChange(setMax(tiers, index, n))
                }
              }}
            />
          )}

          <Input
            type="number"
            min={0}
            max={100}
            value={tier.discount_pct}
            onChange={(e) => {
              if (e.target.value === "") {
                return
              }
              const n = Number(e.target.value)
              if (Number.isFinite(n)) {
                onChange(setDiscount(tiers, index, n))
              }
            }}
          />

          <Button
            type="button"
            size="small"
            variant="secondary"
            disabled={tiers.length <= 1}
            onClick={() => onChange(removeTier(tiers, index))}
          >
            Remove
          </Button>
        </div>
      ))}

      <div className="flex items-end gap-2">
        <div className="flex flex-1 flex-col gap-y-1">
          <Label htmlFor="tier-break">New top tier starts at qty</Label>
          <Input
            id="tier-break"
            type="number"
            min={1}
            value={threshold}
            onChange={(e) => setThreshold(e.target.value)}
            placeholder="e.g. 50"
          />
        </div>
        <Button
          type="button"
          size="small"
          variant="secondary"
          onClick={handleAddBreak}
        >
          Add break
        </Button>
      </div>

      <Text size="small" className="text-ui-fg-subtle">
        Tiers start at quantity 1 and are contiguous. The final tier is
        open-ended; enter where a new top discount begins to split it.
      </Text>

      {breakError && (
        <Text size="small" className="text-ui-fg-error">
          {breakError}
        </Text>
      )}

      {!breakError && validationCode && (
        <Text size="small" className="text-ui-fg-error">
          {TIER_ERROR_MESSAGE[validationCode]}
        </Text>
      )}
    </div>
  )
}
