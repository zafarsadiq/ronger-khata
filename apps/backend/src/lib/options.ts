export const OPTION_KINDS = ["shape", "cut", "finish", "backing"] as const
export type OptionKind = (typeof OPTION_KINDS)[number]

export type OptionRow = {
  category_id: string | null
  kind: OptionKind
  code: string
  label_en: string
  label_bn: string
  surcharge_pct: number
  position: number
  is_default: boolean
}

export type ResolvedOptions = Record<OptionKind, OptionRow[]>

export type ChosenOption = {
  code: string
  label_en: string
  label_bn: string
  surcharge_pct: number
}

export type SelectResult =
  | {
      ok: true
      chosen: Partial<Record<OptionKind, ChosenOption>>
      surcharge_pct: number
    }
  | { ok: false; code: "BAD_OPTION" }

/**
 * Per kind: the category's own choices if it has any, otherwise the global ones.
 * Kinds with no choices are simply not offered for that product.
 */
export function resolveOptions(
  rows: OptionRow[],
  categoryIds: string[]
): ResolvedOptions {
  const out = { shape: [], cut: [], finish: [], backing: [] } as ResolvedOptions

  for (const kind of OPTION_KINDS) {
    const own = rows.filter(
      (r) =>
        r.kind === kind &&
        r.category_id !== null &&
        categoryIds.includes(r.category_id)
    )
    const pool = own.length
      ? own
      : rows.filter((r) => r.kind === kind && r.category_id === null)

    out[kind] = [...pool].sort((a, b) => a.position - b.position)
  }

  return out
}

/**
 * Validates the customer's selection against what the product offers. A kind that
 * is offered but not selected gets its default (or first) choice. Choosing
 * something that is not offered is refused.
 */
export function selectOptions(
  resolved: ResolvedOptions,
  selected: Record<string, string>
): SelectResult {
  const chosen: Partial<Record<OptionKind, ChosenOption>> = {}
  let surcharge = 0

  for (const kind of OPTION_KINDS) {
    const list = resolved[kind]
    const code = selected[kind]

    if (!list.length) {
      if (code) {
        return { ok: false, code: "BAD_OPTION" }
      }
      continue
    }

    const row = code
      ? list.find((r) => r.code === code)
      : (list.find((r) => r.is_default) ?? list[0])

    if (!row) {
      return { ok: false, code: "BAD_OPTION" }
    }

    chosen[kind] = {
      code: row.code,
      label_en: row.label_en,
      label_bn: row.label_bn,
      surcharge_pct: row.surcharge_pct,
    }
    surcharge += row.surcharge_pct
  }

  return { ok: true, chosen, surcharge_pct: surcharge }
}

export function validateOptionSet(
  options: { code: string; surcharge_pct: number; is_default?: boolean }[]
): "DUPLICATE_CODE" | "MULTIPLE_DEFAULTS" | "INVALID_SURCHARGE" | null {
  const codes = new Set(options.map((o) => o.code))

  if (codes.size !== options.length) {
    return "DUPLICATE_CODE"
  }

  if (options.filter((o) => o.is_default).length > 1) {
    return "MULTIPLE_DEFAULTS"
  }

  if (options.some((o) => !(o.surcharge_pct >= 0 && o.surcharge_pct <= 100))) {
    return "INVALID_SURCHARGE"
  }

  return null
}
