const { MetadataStorage } = require("@medusajs/framework/mikro-orm/core")

MetadataStorage.clear()

// The HTTP integration test runner derives its throwaway database URL from the
// DB_* variables, while local setups often only provide DATABASE_URL. Fill in
// the missing pieces without logging any values.
if (process.env.DATABASE_URL && !process.env.DB_USERNAME) {
  try {
    const url = new URL(process.env.DATABASE_URL)

    process.env.DB_HOST = process.env.DB_HOST || url.hostname
    process.env.DB_PORT = process.env.DB_PORT || url.port || "5432"
    process.env.DB_USERNAME =
      process.env.DB_USERNAME || decodeURIComponent(url.username)
    process.env.DB_PASSWORD =
      process.env.DB_PASSWORD || decodeURIComponent(url.password)
  } catch {
    // Leave the environment as-is when the URL cannot be parsed.
  }
}
