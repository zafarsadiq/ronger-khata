import { emitEventStep } from "@medusajs/medusa/core-flows"
import {
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { createProofMessageStep } from "./steps/create-proof-message"
import { writeAuditLogStep } from "./steps/write-audit-log"

export const replyToProofWorkflow = createWorkflow(
  "reply-to-proof",
  (input: {
    proof_request_id: string
    customer_id: string
    staff_id: string
    body: string
  }) => {
    const message = createProofMessageStep(
      transform({ input }, (d) => ({
        proof_request_id: d.input.proof_request_id,
        author_type: "staff" as const,
        author_id: d.input.staff_id,
        body: d.input.body,
      }))
    )

    writeAuditLogStep(
      transform({ input }, (d) => ({
        entity: "proof_request",
        entity_id: d.input.proof_request_id,
        action: "staff_reply",
        actor_id: d.input.staff_id,
      }))
    )

    emitEventStep({
      eventName: "sticker.proof.replied",
      data: transform({ input }, (d) => ({
        id: d.input.proof_request_id,
        customer_id: d.input.customer_id,
      })),
    })

    return new WorkflowResponse(message)
  }
)
