import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { defineWidgetConfig } from "@medusajs/admin-sdk"
import { Spinner } from "@medusajs/icons"
import { Button, Container, Text, toast } from "@medusajs/ui"
import { OverrideForm } from "../components/override-form"
import {
  PRICING_QUERY_KEY,
  deletePricingRule,
  errorMessage,
  listPricingRules,
  type PricingRule,
} from "../lib/pricing"

type CategoryData = {
  id: string
  name?: string
}

type CategoryPricingWidgetProps = {
  data: CategoryData
}

function tierSummary(rule: PricingRule | undefined): string {
  if (!rule || rule.tiers === null) {
    return "Inherit global tiers"
  }

  if (!rule.tiers.length) {
    return "No discount tiers"
  }

  return rule.tiers
    .map((t) => {
      const range = t.max_qty != null ? `${t.min_qty}–${t.max_qty}` : `${t.min_qty}+`
      return `${range}: ${t.discount_pct}%`
    })
    .join(", ")
}

const CategoryPricingWidget = ({ data }: CategoryPricingWidgetProps) => {
  const queryClient = useQueryClient()
  const [editorOpen, setEditorOpen] = useState(false)
  const [confirmRemove, setConfirmRemove] = useState(false)

  const { data: rules, isLoading } = useQuery({
    queryKey: PRICING_QUERY_KEY,
    queryFn: listPricingRules,
  })

  const globalRule = rules?.find((r) => r.category_id === null)
  const override = rules?.find((r) => r.category_id === data.id) ?? null

  const removeMutation = useMutation({
    mutationFn: (id: string) => deletePricingRule(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: PRICING_QUERY_KEY })
      toast.success("Override removed; category uses global pricing")
      setConfirmRemove(false)
    },
    onError: (e) => {
      toast.error(errorMessage(e))
      setConfirmRemove(false)
    },
  })

  const pending = removeMutation.isPending

  return (
    <Container className="flex flex-col gap-y-3 px-6 py-4">
      <div className="flex items-center justify-between gap-2">
        <Text size="small" weight="plus">
          Sticker Pricing
        </Text>

        {!isLoading && !editorOpen && override && !confirmRemove && (
          <div className="flex gap-2">
            <Button
              size="small"
              variant="secondary"
              onClick={() => setEditorOpen(true)}
            >
              Edit
            </Button>
            <Button
              size="small"
              variant="secondary"
              onClick={() => setConfirmRemove(true)}
            >
              Remove
            </Button>
          </div>
        )}

        {!isLoading && !editorOpen && override && confirmRemove && (
          <div className="flex gap-2">
            <Button
              size="small"
              variant="primary"
              isLoading={pending}
              disabled={pending}
              onClick={() => removeMutation.mutate(override.id)}
            >
              Confirm remove
            </Button>
            <Button
              size="small"
              variant="secondary"
              disabled={pending}
              onClick={() => setConfirmRemove(false)}
            >
              Cancel
            </Button>
          </div>
        )}

        {!isLoading && !editorOpen && !override && (
          <Button
            size="small"
            variant="secondary"
            onClick={() => setEditorOpen(true)}
          >
            Add override
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-4">
          <Spinner />
        </div>
      ) : override ? (
        <div className="flex flex-col gap-y-1">
          <Text size="small">
            Rate:{" "}
            {override.rate_per_sq_in != null
              ? `${override.rate_per_sq_in} per sq in`
              : "Inherit global rate"}
          </Text>
          <Text size="small" className="text-ui-fg-subtle">
            {tierSummary(override)}
          </Text>
        </div>
      ) : (
        <div className="flex flex-col gap-y-1">
          <Text size="small" className="text-ui-fg-subtle">
            Using global pricing.
          </Text>
          {globalRule && (
            <Text size="small" className="text-ui-fg-subtle">
              Global rate {globalRule.rate_per_sq_in ?? "—"} ·{" "}
              {tierSummary(globalRule)}
            </Text>
          )}
        </div>
      )}

      {editorOpen && (
        <OverrideForm
          open
          onOpenChange={(open) => {
            if (!open) {
              setEditorOpen(false)
              setConfirmRemove(false)
            }
          }}
          categoryId={data.id}
          categoryName={data.name}
          globalRule={globalRule}
          override={override}
        />
      )}
    </Container>
  )
}

export const config = defineWidgetConfig({
  zone: "product_category.details",
})

export default CategoryPricingWidget
