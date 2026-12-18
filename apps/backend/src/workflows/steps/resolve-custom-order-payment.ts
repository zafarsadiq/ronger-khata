import {
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import {
  customOrderPaymentRejection,
  ORDER_NOT_FOUND,
  readCustomOrderState,
} from "../../lib/custom-order"
import { STICKER_MODULE } from "../../modules/sticker"
import StickerModuleService from "../../modules/sticker/service"

export type CustomOrderPaymentSession = {
  id: string
  provider_id: string
  status: string
  amount: unknown
  currency_code?: string
  payment_collection_id: string
}

export type CustomOrderPaymentCollection = {
  id: string
  status?: string
  amount?: unknown
  currency_code?: string
}

export type CustomOrderPaymentContext = {
  order_id: string
  customer_id: string | null
  region_id: string | null
  currency_code: string
  total: unknown
  metadata: Record<string, unknown>
  payment_collection_id: string | null
  payment_collections: CustomOrderPaymentCollection[]
  payment_sessions: CustomOrderPaymentSession[]
}

// Loads an order the signed-in customer owns and rejects payment unless the
// order is in Awaiting Payment and every custom item's latest proof is
// approved. A foreign order looks like it does not exist.
export const resolveCustomOrderPaymentStep = createStep(
  "resolve-custom-order-payment",
  async (input: { order_id: string; customer_id: string }, { container }) => {
    const query = container.resolve(ContainerRegistrationKeys.QUERY)
    const service: StickerModuleService = container.resolve(STICKER_MODULE)

    const { data: orders } = await query.graph({
      entity: "order",
      fields: [
        "id",
        "metadata",
        "customer_id",
        "region_id",
        "currency_code",
        "total",
        "items.id",
        "items.metadata",
        "payment_collections.id",
        "payment_collections.status",
        "payment_collections.amount",
        "payment_collections.captured_amount",
        "payment_collections.currency_code",
        "payment_collections.payment_sessions.id",
        "payment_collections.payment_sessions.provider_id",
        "payment_collections.payment_sessions.status",
        "payment_collections.payment_sessions.amount",
        "payment_collections.payment_sessions.currency_code",
      ],
      filters: { id: input.order_id },
    })
    const order = orders[0]

    if (!order || order.customer_id !== input.customer_id) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, ORDER_NOT_FOUND)
    }

    const state = readCustomOrderState(order.metadata)
    const proofRequestIds = new Set<string>()

    for (const item of order.items ?? []) {
      const requestId = item?.metadata?.proof_request_id as string | undefined

      if (requestId) {
        proofRequestIds.add(requestId)
      }
    }

    const latestProofStatuses = await Promise.all(
      [...proofRequestIds].map(async (requestId) => {
        const [latest] = await service.listProofs({
          proof_request_id: requestId,
          is_latest: true,
        })

        return latest?.status ?? null
      })
    )
    const allProofsApproved =
      latestProofStatuses.length > 0 &&
      latestProofStatuses.every((status) => status === "approved")
    const rejection = customOrderPaymentRejection({
      state,
      allProofsApproved,
    })

    if (rejection) {
      throw new MedusaError(MedusaError.Types.NOT_ALLOWED, rejection)
    }

    const collections = (order.payment_collections ?? []) as Array<
      Record<string, any>
    >
    const paymentSessions = collections.flatMap((collection) =>
      (collection.payment_sessions ?? []).map(
        (session: Record<string, any>): CustomOrderPaymentSession => ({
          id: session.id as string,
          provider_id: session.provider_id as string,
          status: (session.status as string) ?? "pending",
          amount: session.amount,
          currency_code: session.currency_code as string | undefined,
          payment_collection_id: collection.id as string,
        })
      )
    )

    return new StepResponse<CustomOrderPaymentContext>({
      order_id: order.id,
      customer_id: (order.customer_id as string | null) ?? null,
      region_id: (order.region_id as string | null) ?? null,
      currency_code: order.currency_code,
      total: order.total,
      metadata: (order.metadata ?? {}) as Record<string, unknown>,
      payment_collection_id:
        (collections[0]?.id as string | undefined) ?? null,
      payment_collections: collections.map((collection) => ({
        id: collection.id as string,
        status: collection.status as string | undefined,
        amount: collection.amount,
        currency_code: collection.currency_code as string | undefined,
      })),
      payment_sessions: paymentSessions,
    })
  }
)
