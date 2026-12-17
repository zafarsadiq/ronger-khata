import { useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import {
  Button,
  Checkbox,
  Drawer,
  FocusModal,
  Input,
  Label,
  Text,
  toast,
} from "@medusajs/ui"
import { TierEditor } from "./tier-editor"
import {
  PRICING_QUERY_KEY,
  TIER_ERROR_MESSAGE,
  errorMessage,
  upsertPricingRule,
  validateTiers,
  type DiscountTier,
  type PricingRule,
  type UpsertPricingRuleBody,
} from "../lib/pricing"

type OverrideFormProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  categoryId: string
  categoryName?: string
  globalRule?: PricingRule
  override: PricingRule | null
}

export function OverrideForm({
  open,
  onOpenChange,
  categoryId,
  categoryName,
  globalRule,
  override,
}: OverrideFormProps) {
  const queryClient = useQueryClient()
  const isEdit = override !== null

  const [inheritRate, setInheritRate] = useState<boolean>(
    override ? override.rate_per_sq_in === null : false
  )
  const [rate, setRate] = useState<string>(
    override?.rate_per_sq_in != null
      ? String(override.rate_per_sq_in)
      : ""
  )
  const [inheritTiers, setInheritTiers] = useState<boolean>(
    override ? override.tiers === null : true
  )
  const [tiers, setTiers] = useState<DiscountTier[]>(() => {
    const seed = override?.tiers ?? globalRule?.tiers ?? []
    return seed.map((t) => ({ ...t }))
  })
  const [formError, setFormError] = useState<string | null>(null)

  const upsert = useMutation({
    mutationFn: (body: UpsertPricingRuleBody) => upsertPricingRule(body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: PRICING_QUERY_KEY })
      toast.success(isEdit ? "Override updated" : "Override added")
      onOpenChange(false)
    },
    onError: (e) => {
      toast.error(errorMessage(e))
    },
  })

  const handleSubmit = () => {
    setFormError(null)

    let rateValue: number | null = null
    if (!inheritRate) {
      const n = Number(rate)
      if (!rate.trim() || !Number.isFinite(n) || n <= 0) {
        setFormError("Enter a positive rate, or check “Inherit global rate”.")
        return
      }
      rateValue = n
    }

    let tiersValue: DiscountTier[] | null = null
    if (!inheritTiers) {
      const code = validateTiers(tiers)
      if (code) {
        setFormError(TIER_ERROR_MESSAGE[code])
        return
      }
      tiersValue = tiers
    }

    if (rateValue === null && tiersValue === null) {
      setFormError(
        "An override must customize the rate or the tiers. To use global pricing again, remove the override."
      )
      return
    }

    upsert.mutate({
      category_id: categoryId,
      rate_per_sq_in: rateValue,
      tiers: tiersValue,
    })
  }

  const pending = upsert.isPending

  const fields = (
    <div className="flex flex-col gap-y-4">
      {categoryName && (
        <Text size="small" className="text-ui-fg-subtle">
          Category: {categoryName}
        </Text>
      )}

      {globalRule && (
        <Text size="small" className="text-ui-fg-subtle">
          Global rate: {globalRule.rate_per_sq_in ?? "—"} per sq in
        </Text>
      )}

      <div className="flex flex-col gap-y-2">
        <div className="flex items-center gap-x-2">
          <Checkbox
            id="inherit-rate"
            checked={inheritRate}
            onCheckedChange={(c) => setInheritRate(c === true)}
          />
          <Label htmlFor="inherit-rate">Inherit global rate</Label>
        </div>

        {!inheritRate && (
          <div className="flex flex-col gap-y-1">
            <Label htmlFor="override-rate">Custom rate per sq in</Label>
            <Input
              id="override-rate"
              type="number"
              step="0.01"
              min="0"
              value={rate}
              onChange={(e) => setRate(e.target.value)}
              placeholder={
                globalRule?.rate_per_sq_in != null
                  ? String(globalRule.rate_per_sq_in)
                  : "Rate"
              }
            />
          </div>
        )}
      </div>

      <div className="flex flex-col gap-y-2">
        <div className="flex items-center gap-x-2">
          <Checkbox
            id="inherit-tiers"
            checked={inheritTiers}
            onCheckedChange={(c) => setInheritTiers(c === true)}
          />
          <Label htmlFor="inherit-tiers">Inherit global discount tiers</Label>
        </div>

        {!inheritTiers && (
          <div className="flex flex-col gap-y-2">
            <TierEditor tiers={tiers} onChange={setTiers} />
          </div>
        )}
      </div>

      {formError && (
        <Text size="small" className="text-ui-fg-error">
          {formError}
        </Text>
      )}
    </div>
  )

  const actions = (
    <>
      <Button
        size="small"
        variant="secondary"
        onClick={() => onOpenChange(false)}
        disabled={pending}
      >
        Cancel
      </Button>
      <Button
        size="small"
        onClick={handleSubmit}
        isLoading={pending}
        disabled={pending}
      >
        Save
      </Button>
    </>
  )

  if (isEdit) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <Drawer.Content>
          <Drawer.Header>
            <Drawer.Title>Edit category override</Drawer.Title>
          </Drawer.Header>
          <Drawer.Body className="flex-1 overflow-auto p-4">
            {fields}
          </Drawer.Body>
          <Drawer.Footer>
            <div className="flex items-center justify-end gap-x-2">
              {actions}
            </div>
          </Drawer.Footer>
        </Drawer.Content>
      </Drawer>
    )
  }

  return (
    <FocusModal open={open} onOpenChange={onOpenChange}>
      <FocusModal.Content>
        <div className="flex h-full flex-col overflow-hidden">
          <FocusModal.Header>
            <div className="flex items-center justify-end gap-x-2">
              {actions}
            </div>
          </FocusModal.Header>
          <FocusModal.Body className="flex-1 overflow-auto">
            <div className="flex flex-col gap-y-4 p-6">
              <Text size="small" weight="plus">
                Add category override
              </Text>
              {fields}
            </div>
          </FocusModal.Body>
        </div>
      </FocusModal.Content>
    </FocusModal>
  )
}
