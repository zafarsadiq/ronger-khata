import { emitEventStep, updateOrdersStep } from "@medusajs/medusa/core-flows"
import {
  createWorkflow,
  transform,
  when,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import {
  buildOrderCustomStatusChangedPayload,
  CUSTOM_ORDER_STATE_METADATA_KEY,
  ORDER_CUSTOM_STATUS_CHANGED_EVENT,
} from "../lib/custom-order"
import { loadOwnedLatestProofStep } from "./steps/load-owned-latest-proof"
import { resolveApprovalOrderTransitionStep } from "./steps/resolve-approval-order-transition"
import { setProofStatusStep } from "./steps/set-proof-status"
import { writeAuditLogStep } from "./steps/write-audit-log"

// Records customer, proof version and timestamp. Only the latest version can be
// approved, so an older approval can never unlock payment. Approving the last
// outstanding custom item moves the linked order to Awaiting Payment.
export const approveProofWorkflow = createWorkflow(
  "approve-proof",
  (input: { proof_id: string; customer_id: string }) => {
    const proof = loadOwnedLatestProofStep({
      proof_id: input.proof_id,
      customer_id: input.customer_id,
    })

    const approved = setProofStatusStep({
      proof_id: input.proof_id,
      status: "approved",
      approved_by: input.customer_id,
    })

    writeAuditLogStep(
      transform({ input, proof, approved }, (d) => ({
        entity: "proof",
        entity_id: d.proof.id,
        action: "approved",
        actor_id: d.input.customer_id,
        data: { version: d.proof.version, approved_at: d.approved.approved_at },
      }))
    )

    emitEventStep({
      eventName: "sticker.proof.approved",
      data: transform({ proof }, (d) => ({
        id: d.proof.id,
        proof_request_id: d.proof.proof_request_id,
      })),
    })

    const transition = resolveApprovalOrderTransitionStep(
      transform({ proof, approved }, (d) => ({
        proof_request_id: d.proof.proof_request_id,
      }))
    )

    when(
      "enter-awaiting-payment",
      { transition },
      ({ transition }) => transition.should_transition
    ).then(() => {
      updateOrdersStep(
        transform({ transition }, (d) => ({
          selector: { id: d.transition.order_id ?? "" },
          update: {
            metadata: {
              ...(d.transition.metadata ?? {}),
              [CUSTOM_ORDER_STATE_METADATA_KEY]: d.transition.to_state,
            },
          },
        }))
      )

      writeAuditLogStep(
        transform({ input, proof, transition }, (d) => ({
          entity: "order",
          entity_id: d.transition.order_id ?? "",
          action: "status_changed",
          actor_id: d.input.customer_id,
          data: {
            from: d.transition.from_state,
            to: d.transition.to_state,
            proof_id: d.proof.id,
            proof_request_id: d.proof.proof_request_id,
            version: d.proof.version,
          },
        }))
      ).config({ name: "write-order-status-audit-log" })

      emitEventStep({
        eventName: ORDER_CUSTOM_STATUS_CHANGED_EVENT,
        data: transform({ proof, transition }, (d) =>
          buildOrderCustomStatusChangedPayload({
            order_id: d.transition.order_id ?? "",
            customer_id: d.transition.customer_id,
            custom_order_state: d.transition.to_state ?? "awaiting_payment",
            previous_state: d.transition.from_state,
            proof_id: d.proof.id,
            proof_request_id: d.proof.proof_request_id,
          })
        ),
      }).config({ name: "emit-order-custom-status-changed" })
    })

    return new WorkflowResponse(approved)
  }
)
