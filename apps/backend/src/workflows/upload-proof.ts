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
import { createProofVersionStep } from "./steps/create-proof-version"
import { guardProofUploadStep } from "./steps/guard-proof-upload"
import { writeAuditLogStep } from "./steps/write-audit-log"

// Staff upload the first proof or a revised version of a request. A revision
// before payment returns the linked order to Awaiting Proof; a paid order is
// final and rejects the upload.
export const uploadProofWorkflow = createWorkflow(
  "upload-proof",
  (input: { proof_request_id: string; file_key: string; staff_id: string }) => {
    const guard = guardProofUploadStep({
      proof_request_id: input.proof_request_id,
    })

    const proof = createProofVersionStep(
      transform({ input, guard }, (d) => ({
        proof_request_id: d.input.proof_request_id,
        file_key: d.input.file_key,
      }))
    )

    const auditInput = transform({ input, proof }, (d) => ({
      entity: "proof",
      entity_id: d.proof.id,
      action: "uploaded",
      actor_id: d.input.staff_id,
      data: { version: d.proof.version },
    }))
    writeAuditLogStep(auditInput)

    emitEventStep({
      eventName: "sticker.proof.ready",
      data: transform({ proof }, (d) => ({
        id: d.proof.id,
        customer_id: d.proof.customer_id,
        version: d.proof.version,
      })),
    })

    when(
      "revert-order-to-awaiting-proof",
      { guard, proof },
      ({ guard }) => guard.should_revert
    ).then(() => {
      updateOrdersStep(
        transform({ guard }, (d) => ({
          selector: { id: d.guard.order_id ?? "" },
          update: {
            metadata: {
              ...(d.guard.metadata ?? {}),
              [CUSTOM_ORDER_STATE_METADATA_KEY]: d.guard.to_state,
            },
          },
        }))
      )

      writeAuditLogStep(
        transform({ input, proof, guard }, (d) => ({
          entity: "order",
          entity_id: d.guard.order_id ?? "",
          action: "status_changed",
          actor_id: d.input.staff_id,
          data: {
            from: d.guard.from_state,
            to: d.guard.to_state,
            reason: "proof_revision",
            proof_id: d.proof.id,
            proof_request_id: d.input.proof_request_id,
            version: d.proof.version,
          },
        }))
      ).config({ name: "write-order-status-audit-log" })

      emitEventStep({
        eventName: ORDER_CUSTOM_STATUS_CHANGED_EVENT,
        data: transform({ input, proof, guard }, (d) =>
          buildOrderCustomStatusChangedPayload({
            order_id: d.guard.order_id ?? "",
            customer_id: d.guard.customer_id,
            custom_order_state: d.guard.to_state ?? "awaiting_proof",
            previous_state: d.guard.from_state,
            proof_id: d.proof.id,
            proof_request_id: d.input.proof_request_id,
          })
        ),
      }).config({ name: "emit-order-custom-status-changed" })
    })

    return new WorkflowResponse(proof)
  }
)
