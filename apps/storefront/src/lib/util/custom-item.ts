import type { ProofRequest } from "@lib/data/proofs"
import { isCustomItem } from "@lib/util/custom-order"

export type CustomItemOption = {
  code?: string
  label_en?: string
  label_bn?: string
  surcharge_pct?: number
}

export type CustomItemMetadata = {
  proofRequestId?: string
  productTitle?: string
  widthIn?: number
  heightIn?: number
  areaSqIn?: number
  options: CustomItemOption[]
  artworkFilename?: string
}

type ItemLike = {
  id?: string | null
  metadata?: Record<string, unknown> | null
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value)

const readString = (value: unknown): string | undefined =>
  typeof value === "string" && value.length > 0 ? value : undefined

const readNumber = (value: unknown): number | undefined =>
  typeof value === "number" && Number.isFinite(value) ? value : undefined

/**
 * Reads the Custom Sticker metadata carried on a cart/order line item.
 * The private `artwork_key` storage key is intentionally never exposed.
 */
export function readCustomItemMetadata(
  metadata: Record<string, unknown> | null | undefined
): CustomItemMetadata | null {
  if (!isRecord(metadata) || !isCustomItem({ metadata })) {
    return null
  }

  const options: CustomItemOption[] = isRecord(metadata.options)
    ? Object.values(metadata.options)
        .filter(isRecord)
        .map((option) => ({
          code: readString(option.code),
          label_en: readString(option.label_en),
          label_bn: readString(option.label_bn),
          surcharge_pct: readNumber(option.surcharge_pct),
        }))
    : []

  return {
    proofRequestId: readString(metadata.proof_request_id),
    productTitle: readString(metadata.product_title),
    widthIn: readNumber(metadata.width_in),
    heightIn: readNumber(metadata.height_in),
    areaSqIn: readNumber(metadata.area_sq_in),
    options,
    artworkFilename: readString(metadata.artwork_filename),
  }
}

export function customOptionLabel(
  option: CustomItemOption,
  locale: "bn" | "en"
): string {
  const localized = locale === "bn" ? option.label_bn : option.label_en

  return localized ?? option.label_en ?? option.code ?? ""
}

/**
 * Finds the Proof Request that belongs to a custom order line item. The item
 * metadata carries the Proof Request id set when it was added to the cart; the
 * linked line item id is the fallback.
 */
export function findProofRequestForItem(
  requests: ProofRequest[],
  item: ItemLike
): ProofRequest | undefined {
  const metadata = readCustomItemMetadata(item.metadata)

  if (!metadata) {
    return undefined
  }

  if (metadata.proofRequestId) {
    const byRequestId = requests.find((r) => r.id === metadata.proofRequestId)
    if (byRequestId) {
      return byRequestId
    }
  }

  if (item.id) {
    return requests.find((r) => r.line_item_id === item.id)
  }

  return undefined
}
