"use server"

import { sdk } from "@lib/config"

export type District = {
  id: string
  name: string
  charge: number | null
}

export const listDistricts = async (): Promise<District[]> => {
  return sdk.client
    .fetch<{ districts: District[] }>("/store/districts", {
      method: "GET",
      cache: "no-store",
    })
    .then(({ districts }) => districts ?? [])
    .catch(() => [])
}
