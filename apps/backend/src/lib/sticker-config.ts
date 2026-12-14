import { QuoteOptions } from "./pricing"

// Defaults match the open items in the project brief and are overridable by env.
export function getQuoteOptions(): QuoteOptions {
  return {
    minSize: Number(process.env.STICKER_MIN_SIZE_IN ?? 1),
    maxSize: Number(process.env.STICKER_MAX_SIZE_IN ?? 12),
    roundTo: Number(process.env.STICKER_PRICE_ROUND_TO ?? 1),
  }
}

// Quantities shown in the picker. Configurable without code changes.
export function getQuantityPresets(): number[] {
  const parsed = (process.env.STICKER_QUANTITY_PRESETS ?? "10,50,100,200,300,500,1000")
    .split(",")
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isInteger(n) && n >= 1)

  return [...new Set(parsed)].sort((a, b) => a - b)
}

export function getUploadRules() {
  return {
    maxBytes: Number(process.env.STICKER_UPLOAD_MAX_MB ?? 50) * 1024 * 1024,
    mimeTypes: (
      process.env.STICKER_UPLOAD_MIME_TYPES ??
      "image/png,image/jpeg,image/svg+xml,application/pdf"
    )
      .split(",")
      .map((s) => s.trim()),
  }
}
