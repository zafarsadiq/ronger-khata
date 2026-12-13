import {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { createUploadUrlWorkflow } from "../../../../workflows/create-upload-url"
import { PostProofUploadUrlType } from "../validators"

export async function POST(
  req: AuthenticatedMedusaRequest<PostProofUploadUrlType>,
  res: MedusaResponse
) {
  const { result } = await createUploadUrlWorkflow(req.scope).run({
    input: {
      scope: "proof",
      owner_id: req.auth_context.actor_id,
      filename: req.validatedBody.filename,
      mime_type: req.validatedBody.mime_type,
      size: req.validatedBody.size,
    },
  })

  res.json({ upload: result })
}
