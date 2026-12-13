import { emitEventStep } from "@medusajs/medusa/core-flows"
import {
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { createProofVersionStep } from "./steps/create-proof-version"
import { writeAuditLogStep } from "./steps/write-audit-log"

// Staff upload the first proof or a revised version of a request.
export const uploadProofWorkflow = createWorkflow(
  "upload-proof",
  (input: { proof_request_id: string; file_key: string; staff_id: string }) => {
    const proof = createProofVersionStep({
      proof_request_id: input.proof_request_id,
      file_key: input.file_key,
    })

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

    return new WorkflowResponse(proof)
  }
)
