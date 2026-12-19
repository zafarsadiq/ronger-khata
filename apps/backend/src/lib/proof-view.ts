import { MedusaContainer } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { STICKER_MODULE } from "../modules/sticker"
import StickerModuleService from "../modules/sticker/service"

// Read model for the customer dashboard and the admin queue. Storage keys are
// swapped for short-lived presigned download URLs; keys are never returned.
export async function listProofViews(
  container: MedusaContainer,
  filters: { customer_id?: string; id?: string; order_id?: string } = {}
) {
  const service: StickerModuleService = container.resolve(STICKER_MODULE)
  const fileModule = container.resolve(Modules.FILE)
  const requests = await service.listProofRequests(filters, {
    order: { created_at: "DESC" },
  })

  return Promise.all(
    requests.map(async (r) => {
      const [proofs, messages] = await Promise.all([
        service.listProofs(
          { proof_request_id: r.id },
          { order: { version: "DESC" } }
        ),
        service.listProofMessages(
          { proof_request_id: r.id },
          { order: { created_at: "ASC" } }
        ),
      ])

      const { artwork_key, ...request } = r
      const latest = proofs.find((p) => p.is_latest)

      return {
        ...request,
        // Derived workflow state: no proof yet means awaiting proof.
        status: latest ? latest.status : "awaiting_proof",
        artwork_url: (await fileModule.retrieveFile(artwork_key)).url,
        proofs: await Promise.all(
          proofs.map(async ({ file_key, ...p }) => ({
            ...p,
            url: (await fileModule.retrieveFile(file_key)).url,
          }))
        ),
        messages,
      }
    })
  )
}
