type ProofLister = {
  listProofs(filters: {
    proof_request_id: string
    is_latest: true
  }): Promise<Array<{ status?: string | null }>>
}

// Latest proof status for every Proof Request, shared by order preparation,
// approval transitions, payment validation and the order.placed safety net.
export async function latestProofStatusesForRequests(
  service: ProofLister,
  proofRequestIds: Iterable<string>
): Promise<Array<string | null>> {
  const ids = [...new Set(proofRequestIds)]

  return Promise.all(
    ids.map(async (proof_request_id) => {
      const [latest] = await service.listProofs({
        proof_request_id,
        is_latest: true,
      })

      return latest?.status ?? null
    })
  )
}
