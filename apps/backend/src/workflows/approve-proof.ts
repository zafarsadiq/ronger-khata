import { emitEventStep } from "@medusajs/medusa/core-flows"
import {
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { loadOwnedLatestProofStep } from "./steps/load-owned-latest-proof"
import { setProofStatusStep } from "./steps/set-proof-status"
import { writeAuditLogStep } from "./steps/write-audit-log"

// Records customer, proof version and timestamp. Only the latest version can be
// approved, so an older approval can never unlock checkout.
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

    return new WorkflowResponse(approved)
  }
)
