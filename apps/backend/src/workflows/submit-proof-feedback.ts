import {
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { createProofMessageStep } from "./steps/create-proof-message"
import { loadOwnedLatestProofStep } from "./steps/load-owned-latest-proof"
import { setProofStatusStep } from "./steps/set-proof-status"
import { writeAuditLogStep } from "./steps/write-audit-log"

export const submitProofFeedbackWorkflow = createWorkflow(
  "submit-proof-feedback",
  (input: { proof_id: string; customer_id: string; body: string }) => {
    const proof = loadOwnedLatestProofStep({
      proof_id: input.proof_id,
      customer_id: input.customer_id,
    })

    const message = createProofMessageStep(
      transform({ input, proof }, (d) => ({
        proof_request_id: d.proof.proof_request_id,
        proof_id: d.proof.id,
        author_type: "customer" as const,
        author_id: d.input.customer_id,
        body: d.input.body,
      }))
    )

    setProofStatusStep({
      proof_id: input.proof_id,
      status: "changes_requested",
    })

    writeAuditLogStep(
      transform({ input, proof }, (d) => ({
        entity: "proof",
        entity_id: d.proof.id,
        action: "changes_requested",
        actor_id: d.input.customer_id,
        data: { version: d.proof.version },
      }))
    )

    return new WorkflowResponse(message)
  }
)
