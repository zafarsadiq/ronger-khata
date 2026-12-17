export type SocialProvider = "google" | "facebook"

// Server side. SOCIAL_LOGIN lists the providers the backend has credentials for.
export const socialProviders = (): SocialProvider[] => {
  const enabled = (process.env.SOCIAL_LOGIN ?? "").split(",").map((s) => s.trim())

  return (["google", "facebook"] as const).filter((p) => enabled.includes(p))
}
