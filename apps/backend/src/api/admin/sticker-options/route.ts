import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { STICKER_MODULE } from "../../../modules/sticker"
import StickerModuleService from "../../../modules/sticker/service"
import { replaceStickerOptionsWorkflow } from "../../../workflows/replace-sticker-options"
import { PutStickerOptionsType } from "./validators"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const service: StickerModuleService = req.scope.resolve(STICKER_MODULE)
  const options = await service.listStickerOptions(
    {},
    { order: { kind: "ASC", position: "ASC" } }
  )

  res.json({ options })
}

// Replace the choices of one kind, globally or for one category.
export async function PUT(
  req: MedusaRequest<PutStickerOptionsType>,
  res: MedusaResponse
) {
  const { result } = await replaceStickerOptionsWorkflow(req.scope).run({
    input: req.validatedBody,
  })

  res.json({ options: result })
}
