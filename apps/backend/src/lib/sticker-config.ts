import { QuoteOptions } from "./pricing"

// Defaults match the open items in the project brief and are overridable by env.
export function getQuoteOptions(): QuoteOptions {
  return {
    minSize: Number(process.env.STICKER_MIN_SIZE_IN ?? 1),
    maxSize: Number(process.env.STICKER_MAX_SIZE_IN ?? 12),
    roundTo: Number(process.env.STICKER_PRICE_ROUND_TO ?? 1),
  }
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
