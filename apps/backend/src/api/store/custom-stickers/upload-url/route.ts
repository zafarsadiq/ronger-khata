import {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { createUploadUrlWorkflow } from "../../../../workflows/create-upload-url"
import { PostUploadUrlType } from "../validators"

export async function POST(
  req: AuthenticatedMedusaRequest<PostUploadUrlType>,
  res: MedusaResponse
) {
  const { result } = await createUploadUrlWorkflow(req.scope).run({
    input: {
      scope: "artwork",
      owner_id: req.auth_context.actor_id,
      filename: req.validatedBody.filename,
      mime_type: req.validatedBody.mime_type,
      size: req.validatedBody.size,
    },
  })

  res.json({ upload: result })
}
