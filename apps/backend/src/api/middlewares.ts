import {
  allowFields,
  authenticate,
  configureStoreSearch,
  defineMiddlewares,
  validateAndTransformBody,
  type MedusaRequest,
  type MedusaResponse,
} from "@medusajs/framework/http"
import {
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils"
import type { NextFunction, Request, Response } from "express"
import multer from "multer"
import {
  CUSTOM_CART_REQUIRES_DEFERRED_CHECKOUT,
  isCustomItem,
} from "../lib/custom-order"
import { getUploadRules } from "../lib/sticker-config"
import {
  PostCartItem,
  PostCompleteCustomCart,
  PostQuantityPrices,
  PostQuote,
} from "./store/custom-stickers/validators"
import {
  PostCustomOrderPaymentSession,
  PostCustomOrderPaymentSessionClientData,
  PostCustomOrderPay,
} from "./store/custom-orders/validators"
import { PostProofFeedback } from "./store/proofs/validators"
import {
  PostProofReply,
  PostProofVersion,
} from "./admin/proofs/validators"
import { PutPricingRule } from "./admin/sticker-pricing/validators"
import { PutStickerOptions } from "./admin/sticker-options/validators"
import {
  CreateDistrict,
  UpdateDistrict,
} from "./admin/districts/validators"

const customerAuth = authenticate("customer", ["session", "bearer"])

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: getUploadRules().maxBytes },
})

// Staff proof uploads are not capped by type or size.
const proofUpload = multer({
  storage: multer.memoryStorage(),
})

// Multer rejects oversized files before the route runs; map that to the same
// error code the client already translates.
const uploadSingleFileFrom =
  (instance: ReturnType<typeof multer>) =>
  (req: Request, res: Response, next: NextFunction) => {
    instance.single("file")(req, res, (err: unknown) => {
      if (err) {
        next(new MedusaError(MedusaError.Types.INVALID_DATA, "FILE_REJECTED"))
        return
      }

      next()
    })
  }

const uploadSingleFile = uploadSingleFileFrom(upload)
const uploadProofFile = uploadSingleFileFrom(proofUpload)

// Paid checkout must never complete a cart containing a Custom Sticker: the
// rejection happens before payment validation so the client gets the stable
// error code even when no payment session exists.
const rejectCustomCartCheckout = async (
  req: MedusaRequest,
  _res: MedusaResponse,
  next: NextFunction
) => {
  try {
    const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
    const { data } = await query.graph({
      entity: "cart",
      fields: ["id", "items.id", "items.metadata"],
      filters: { id: req.params.id },
    })
    const cart = data[0]

    if (cart?.items?.some(isCustomItem)) {
      next(
        new MedusaError(
          MedusaError.Types.NOT_ALLOWED,
          CUSTOM_CART_REQUIRES_DEFERRED_CHECKOUT
        )
      )
      return
    }

    next()
  } catch (error) {
    next(error)
  }
}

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
      matcher: "/store/custom-stickers/artwork",
      middlewares: [customerAuth, uploadSingleFile],
    },
    {
      method: ["POST"],
      matcher: "/store/custom-stickers/cart-items",
      middlewares: [customerAuth, validateAndTransformBody(PostCartItem)],
    },
    {
      method: ["POST"],
      matcher: "/store/custom-stickers/complete-cart",
      middlewares: [
        customerAuth,
        validateAndTransformBody(PostCompleteCustomCart),
      ],
    },
    {
      method: ["POST"],
      matcher: "/store/carts/:id/complete",
      middlewares: [rejectCustomCartCheckout],
    },
    // Paying an existing Custom Order. Every step verifies the signed-in
    // customer owns the order before touching payment.
    {
      method: ["POST"],
      matcher: "/store/custom-orders/:id/payment-collection",
      middlewares: [customerAuth],
    },
    {
      method: ["POST"],
      matcher: "/store/custom-orders/:id/payment-sessions",
      middlewares: [
        customerAuth,
        validateAndTransformBody(PostCustomOrderPaymentSession),
      ],
    },
    {
      method: ["POST"],
      matcher: "/store/custom-orders/:id/payment-sessions/:session_id",
      middlewares: [
        customerAuth,
        validateAndTransformBody(PostCustomOrderPaymentSessionClientData),
      ],
    },
    {
      method: ["POST"],
      matcher: "/store/custom-orders/:id/pay",
      middlewares: [customerAuth, validateAndTransformBody(PostCustomOrderPay)],
    },
    // Order metadata carries the custom order state. allowFields must be a
    // global middleware so it runs before query validation.
    {
      matcher: "/store/orders",
      middlewares: [allowFields("metadata")],
    },
    {
      matcher: "/store/orders/:id",
      middlewares: [allowFields("metadata")],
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
      matcher: "/admin/proofs/upload",
      middlewares: [uploadProofFile],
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
    {
      method: ["POST"],
      matcher: "/admin/districts",
      middlewares: [validateAndTransformBody(CreateDistrict)],
    },
    {
      method: ["PATCH"],
      matcher: "/admin/districts/:id",
      middlewares: [validateAndTransformBody(UpdateDistrict)],
    },
  ],
})
