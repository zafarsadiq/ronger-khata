import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Spinner } from "@medusajs/icons"
import {
  Button,
  Container,
  Input,
  Label,
  Text,
  toast,
} from "@medusajs/ui"
import { TierEditor } from "../../components/tier-editor"
import {
  PRICING_QUERY_KEY,
  TIER_ERROR_MESSAGE,
  errorMessage,
  listPricingRules,
  upsertPricingRule,
  validateTiers,
  type DiscountTier,
  type PricingRule,
} from "../../lib/pricing"

export const config = defineRouteConfig({ label: "Sticker Pricing" })

type GlobalRuleFormProps = {
  rule?: PricingRule
  saving: boolean
  onSave: (input: { rate_per_sq_in: number; tiers: DiscountTier[] }) => void
}

function GlobalRuleForm({ rule, saving, onSave }: GlobalRuleFormProps) {
  const [rate, setRate] = useState<string>(
    rule?.rate_per_sq_in != null ? String(rule.rate_per_sq_in) : ""
  )
  const [tiers, setTiers] = useState<DiscountTier[]>(() =>
    rule?.tiers
      ? rule.tiers.map((t) => ({ ...t }))
      : [{ min_qty: 1, max_qty: null, discount_pct: 0 }]
  )
  const [error, setError] = useState<string | null>(null)

  const handleSave = () => {
    setError(null)

    const rateValue = Number(rate)
    if (!rate.trim() || !Number.isFinite(rateValue) || rateValue <= 0) {
      setError("Enter a positive rate per square inch.")
      return
    }

    const code = validateTiers(tiers)
    if (code) {
      setError(TIER_ERROR_MESSAGE[code])
      return
    }

    onSave({ rate_per_sq_in: rateValue, tiers })
  }

  return (
    <Container className="flex flex-col gap-y-4 px-6 py-4">
      <div className="flex flex-col gap-y-1">
        <Text size="small" weight="plus">
          Global pricing rule
        </Text>
        <Text size="small" className="text-ui-fg-subtle">
          Applied to every product unless a category override sets its own
          rate or tiers.
        </Text>
      </div>

      <div className="flex max-w-sm flex-col gap-y-1">
        <Label htmlFor="global-rate">Rate per square inch</Label>
        <Input
          id="global-rate"
          type="number"
          step="0.01"
          min="0"
          value={rate}
          onChange={(e) => setRate(e.target.value)}
          placeholder="e.g. 2.50"
        />
      </div>

      <div className="flex flex-col gap-y-2">
        <Label>Quantity discount tiers</Label>
        <TierEditor tiers={tiers} onChange={setTiers} />
      </div>

      {error && (
        <Text size="small" className="text-ui-fg-error">
          {error}
        </Text>
      )}

      <div>
        <Button
          size="small"
          onClick={handleSave}
          isLoading={saving}
          disabled={saving}
        >
          Save global rule
        </Button>
      </div>
    </Container>
  )
}

const StickerPricingPage = () => {
  const queryClient = useQueryClient()

  const { data: rules, isLoading } = useQuery({
    queryKey: PRICING_QUERY_KEY,
    queryFn: listPricingRules,
  })

  const globalRule = rules?.find((r) => r.category_id === null)

  const upsert = useMutation({
    mutationFn: (body: {
      category_id: null
      rate_per_sq_in: number
      tiers: DiscountTier[]
    }) => upsertPricingRule(body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: PRICING_QUERY_KEY })
      toast.success("Global pricing saved")
    },
    onError: (e) => toast.error(errorMessage(e)),
  })

  return (
    <div className="flex flex-col gap-y-4 p-6">
      <div className="flex flex-col gap-y-1">
        <Text size="large" weight="plus">
          Sticker Pricing
        </Text>
        <Text size="small" className="text-ui-fg-subtle">
          Global rate and quantity discounts. Category overrides are managed
          on each category page.
        </Text>
      </div>

      {isLoading ? (
        <Container className="flex items-center justify-center p-8">
          <Spinner />
        </Container>
      ) : (
        <GlobalRuleForm
          key={globalRule?.id ?? "new"}
          rule={globalRule}
          saving={upsert.isPending}
          onSave={(input) =>
            upsert.mutate({ category_id: null, ...input })
          }
        />
      )}
    </div>
  )
}

export default StickerPricingPage
