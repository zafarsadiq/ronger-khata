import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { loadOptions } from "../../lib/option-rules"

// Storefront shape: no ids, only what is needed to render and submit a choice.
export const loadOptionsStep = createStep(
  "load-options",
  async (input: { category_ids: string[] }, { container }) => {
    const resolved = await loadOptions(container, input.category_ids)
    const view = Object.fromEntries(
      Object.entries(resolved).map(([kind, rows]) => [
        kind,
        rows.map((r) => ({
          code: r.code,
          label_en: r.label_en,
          label_bn: r.label_bn,
          surcharge_pct: r.surcharge_pct,
          is_default: r.is_default,
        })),
      ])
    )

    return new StepResponse(view)
  }
)
