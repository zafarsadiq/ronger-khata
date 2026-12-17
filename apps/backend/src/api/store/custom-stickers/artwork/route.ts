import {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { uploadFileWorkflow } from "../../../../workflows/upload-file"

export async function POST(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) {
  const file = req.file

  if (!file) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "FILE_REJECTED")
  }

  const { result } = await uploadFileWorkflow(req.scope).run({
    input: {
      scope: "artwork",
      owner_id: req.auth_context.actor_id,
      filename: file.originalname,
      mime_type: file.mimetype,
      size: file.size,
      content: file.buffer.toString("base64"),
    },
  })

  res.status(201).json({ upload: result })
}
