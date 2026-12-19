import { sdk } from "./client"

export type District = {
  id: string
  name: string
  charge: number | null
}

export type CreateDistrictBody = {
  name: string
  charge: number | null
}

export type UpdateDistrictBody = {
  name?: string
  charge?: number | null
}

export const DISTRICTS_QUERY_KEY = ["districts"] as const

export async function listDistricts(): Promise<District[]> {
  const res = await sdk.client.fetch<{ districts: District[] }>(
    "/admin/districts"
  )
  return res.districts ?? []
}

export async function createDistrict(
  body: CreateDistrictBody
): Promise<District> {
  const res = await sdk.client.fetch<{ district: District }>(
    "/admin/districts",
    { method: "POST", body }
  )
  return res.district
}

export async function updateDistrict(
  id: string,
  body: UpdateDistrictBody
): Promise<District> {
  const res = await sdk.client.fetch<{ district: District }>(
    `/admin/districts/${id}`,
    { method: "PATCH", body }
  )
  return res.district
}

export async function deleteDistrict(id: string): Promise<void> {
  await sdk.client.fetch(`/admin/districts/${id}`, { method: "DELETE" })
}

const FRIENDLY_ERRORS: Record<string, string> = {
  DISTRICT_NAME_TAKEN: "A district with this name already exists.",
  DISTRICT_NAME_EMPTY: "District name is required.",
  DISTRICT_NOT_FOUND: "This district no longer exists.",
}

export function errorMessage(e: unknown): string {
  const err = e as {
    message?: string
    response?: { data?: { message?: string } }
    body?: { message?: string }
  }

  const raw =
    err?.response?.data?.message ||
    err?.body?.message ||
    err?.message ||
    "Something went wrong. Please try again."

  for (const [code, msg] of Object.entries(FRIENDLY_ERRORS)) {
    if (raw.includes(code)) {
      return msg
    }
  }

  return raw
}
