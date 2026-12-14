import {
  authenticate,
  configureStoreSearch,
  defineMiddlewares,
  validateAndTransformBody,
} from "@medusajs/framework/http"
import {
  PostCartItem,
  PostQuantityPrices,
  PostQuote,
  PostUploadUrl,
} from "./store/custom-stickers/validators"
import { PostProofFeedback } from "./store/proofs/validators"
import {
  PostProofReply,
  PostProofUploadUrl,
  PostProofVersion,
} from "./admin/proofs/validators"
import { PutPricingRule } from "./admin/sticker-pricing/validators"
import { PutStickerOptions } from "./admin/sticker-options/validators"

const customerAuth = authenticate("customer", ["session", "bearer"])

// The product index declares filterable `status` and `sales_channel_ids`, so
// the route narrows it to published products in the key's sales channels.
export default defineMiddlewares({
  routes: [
    {
      method: ["POST"],
      matcher: "/store/search",
      middlewares: [
        configureStoreSearch({
          allowed_indexes: {
            product: true,
          },
        }),
      ],
    },
    // Custom stickers. The quote is public; everything that touches files, carts
    // or proofs needs a signed-in customer.
    {
      method: ["POST"],
      matcher: "/store/custom-stickers/quote",
      middlewares: [validateAndTransformBody(PostQuote)],
    },
    {
      method: ["POST"],
      matcher: "/store/custom-stickers/quantity-prices",
      middlewares: [validateAndTransformBody(PostQuantityPrices)],
    },
    {
      method: ["POST"],
      matcher: "/store/custom-stickers/upload-url",
      middlewares: [customerAuth, validateAndTransformBody(PostUploadUrl)],
    },
    {
      method: ["POST"],
      matcher: "/store/custom-stickers/cart-items",
      middlewares: [customerAuth, validateAndTransformBody(PostCartItem)],
    },
    {
      method: ["GET"],
      matcher: "/store/custom-stickers/cart-status",
      middlewares: [customerAuth],
    },
    {
      method: ["GET"],
      matcher: "/store/proofs",
      middlewares: [customerAuth],
    },
    {
      method: ["POST"],
      matcher: "/store/proofs/:id/feedback",
      middlewares: [customerAuth, validateAndTransformBody(PostProofFeedback)],
    },
    {
      method: ["POST"],
      matcher: "/store/proofs/:id/approve",
      middlewares: [customerAuth],
    },
    // Admin routes are authenticated for staff by default.
    {
      method: ["POST"],
      matcher: "/admin/proofs/upload-url",
      middlewares: [validateAndTransformBody(PostProofUploadUrl)],
    },
    {
      method: ["POST"],
      matcher: "/admin/proofs/:id/versions",
      middlewares: [validateAndTransformBody(PostProofVersion)],
    },
    {
      method: ["POST"],
      matcher: "/admin/proofs/:id/reply",
      middlewares: [validateAndTransformBody(PostProofReply)],
    },
    {
      method: ["PUT"],
      matcher: "/admin/sticker-options",
      middlewares: [validateAndTransformBody(PutStickerOptions)],
    },
    {
      method: ["PUT"],
      matcher: "/admin/sticker-pricing",
      middlewares: [validateAndTransformBody(PutPricingRule)],
    },
  ],
})
