import { useMemo } from "react"
import { useQuery } from "@tanstack/react-query"
import { defineWidgetConfig } from "@medusajs/admin-sdk"
import type { DetailWidgetProps, HttpTypes } from "@medusajs/framework/types"
import { Spinner } from "@medusajs/icons"
import { Badge, Container, Text } from "@medusajs/ui"
import { ProofRequestPanel } from "../components/proof-request-panel"
import {
  errorMessage,
  listProofRequestsForOrder,
  proofsQueryKey,
  type ProofRequest,
} from "../lib/proofs"

type BadgeColor = "grey" | "green" | "blue" | "orange" | "purple"

const ORDER_STATE_LABEL: Record<string, string> = {
  awaiting_proof: "Awaiting proof",
  awaiting_payment: "Awaiting payment",
  paid: "Paid",
}

const ORDER_STATE_COLOR: Record<string, BadgeColor> = {
  awaiting_proof: "orange",
  awaiting_payment: "blue",
  paid: "green",
}

const OrderProofsWidget = ({
  data: order,
}: DetailWidgetProps<HttpTypes.AdminOrder>) => {
  const proofRequestIds = useMemo(
    () =>
      (order.items ?? [])
        .map((item) => item.metadata?.proof_request_id)
        .filter(
          (id): id is string => typeof id === "string" && id.length > 0
        ),
    [order.items]
  )
  const isCustomOrder = proofRequestIds.length > 0

  const { data: requests, isLoading, isError, error } = useQuery({
    queryKey: proofsQueryKey(order.id),
    queryFn: () => listProofRequestsForOrder(order.id),
    enabled: isCustomOrder,
  })

  if (!isCustomOrder) {
    return null
  }

  const orderState =
    typeof order.metadata?.custom_order_state === "string"
      ? order.metadata.custom_order_state
      : undefined

  const requestById = new Map((requests ?? []).map((r) => [r.id, r]))
  const ordered: ProofRequest[] = []
  const seen = new Set<string>()

  for (const id of proofRequestIds) {
    const request = requestById.get(id)

    if (request && !seen.has(request.id)) {
      ordered.push(request)
      seen.add(request.id)
    }
  }

  for (const request of requests ?? []) {
    if (!seen.has(request.id)) {
      ordered.push(request)
      seen.add(request.id)
    }
  }

  return (
    <Container className="divide-y divide-ui-border-base p-0">
      <div className="flex items-start justify-between gap-4 px-6 py-4">
        <div className="flex flex-col gap-y-1">
          <Text size="small" weight="plus">
            Proofs
          </Text>
          <Text size="small" className="text-ui-fg-subtle">
            Proof uploads and customer conversation for the custom items in this
            order.
          </Text>
        </div>
        {orderState && (
          <Badge
            size="2xsmall"
            color={ORDER_STATE_COLOR[orderState] ?? "grey"}
          >
            {ORDER_STATE_LABEL[orderState] ?? orderState}
          </Badge>
        )}
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center px-6 py-8">
          <Spinner />
        </div>
      ) : isError ? (
        <div className="px-6 py-4">
          <Text size="small" className="text-ui-fg-error">
            {errorMessage(error)}
          </Text>
        </div>
      ) : ordered.length === 0 ? (
        <div className="px-6 py-4">
          <Text size="small" className="text-ui-fg-subtle">
            No proof requests found for this order.
          </Text>
        </div>
      ) : (
        ordered.map((request) => (
          <ProofRequestPanel
            key={request.id}
            request={request}
            orderId={order.id}
            orderState={orderState}
          />
        ))
      )}
    </Container>
  )
}

export const config = defineWidgetConfig({
  zone: "order.details",
})

export default OrderProofsWidget
