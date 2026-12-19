import {
  loadEnv,
  defineConfig,
  ContainerRegistrationKeys,
  Modules,
} from '@medusajs/framework/utils'

loadEnv(process.env.NODE_ENV || 'development', process.cwd())

// Social login is on for a provider only when its credentials are set.
const social = (["google", "facebook"] as const).flatMap((id) => {
  const env = id.toUpperCase()
  const clientId = process.env[`${env}_CLIENT_ID`]
  const clientSecret = process.env[`${env}_CLIENT_SECRET`]
  const callbackUrl = process.env[`${env}_CALLBACK_URL`]

  return clientId && clientSecret && callbackUrl
    ? [{
        resolve: id === "google" ? "@medusajs/medusa/auth-google" : "./src/modules/auth-facebook",
        id,
        options: { clientId, clientSecret, callbackUrl },
      }]
    : []
})

module.exports = defineConfig({
  projectConfig: {
    databaseUrl: process.env.DATABASE_URL,
    redisUrl: process.env.REDIS_URL || "redis://localhost:6379",
    http: {
      storeCors: process.env.STORE_CORS!,
      adminCors: process.env.ADMIN_CORS!,
      authCors: process.env.AUTH_CORS!,
      jwtSecret: process.env.JWT_SECRET,
      cookieSecret: process.env.COOKIE_SECRET,
      // Admin users stay on email and password, so a social account can never
      // become an admin.
      authMethodsPerActor: {
        user: ["emailpass"],
        customer: ["emailpass", ...social.map((p) => p.id)],
      },
    }
  },
  modules: [
    { resolve: './src/modules/sticker' },
    { resolve: './src/modules/district' },
    {
      resolve: '@medusajs/medusa/fulfillment',
      dependencies: ['district'],
      options: {
        providers: [
          { resolve: '@medusajs/medusa/fulfillment-manual', id: 'manual' },
          {
            resolve: './src/modules/district/providers/delivery-charge',
            id: 'delivery',
          },
        ],
      },
    },
    {
      resolve: '@medusajs/medusa/auth',
      dependencies: [Modules.CACHE, ContainerRegistrationKeys.LOGGER],
      options: {
        providers: [{ resolve: '@medusajs/medusa/auth-emailpass', id: 'emailpass' }, ...social],
      },
    },
    // Private file storage for customer artwork and proofs. Required for custom
    // sticker uploads: the local provider cannot issue presigned upload URLs.
    ...(process.env.S3_BUCKET
      ? [
          {
            resolve: '@medusajs/medusa/file',
            options: {
              providers: [
                {
                  resolve: '@medusajs/medusa/file-s3',
                  id: 's3',
                  options: {
                    file_url: process.env.S3_FILE_URL,
                    access_key_id: process.env.S3_ACCESS_KEY_ID,
                    secret_access_key: process.env.S3_SECRET_ACCESS_KEY,
                    region: process.env.S3_REGION,
                    bucket: process.env.S3_BUCKET,
                    endpoint: process.env.S3_ENDPOINT || undefined,
                    additional_client_config: process.env.S3_ENDPOINT
                      ? { forcePathStyle: true }
                      : undefined,
                    download_file_duration: 300,
                  },
                },
              ],
            },
          },
        ]
      : []),
  ],
})
