import { createHmac, randomBytes } from "crypto"
import {
  AuthenticationInput,
  AuthenticationResponse,
  AuthIdentityProviderService,
} from "@medusajs/framework/types"
import { AbstractAuthModuleProvider, MedusaError } from "@medusajs/framework/utils"

type Options = { clientId: string; clientSecret: string; callbackUrl: string }

const DIALOG_URL = "https://www.facebook.com/dialog/oauth"
const GRAPH_URL = "https://graph.facebook.com"

export default class FacebookAuthService extends AbstractAuthModuleProvider {
  static identifier = "facebook"
  static DISPLAY_NAME = "Facebook Authentication"

  protected options_: Options

  static validateOptions(options: Record<string, unknown>) {
    for (const key of ["clientId", "clientSecret", "callbackUrl"]) {
      if (!options[key]) {
        throw new MedusaError(MedusaError.Types.INVALID_DATA, `Facebook ${key} is required`)
      }
    }
  }

  constructor(container: Record<string, unknown>, options: Options) {
    // @ts-ignore
    super(...arguments)
    this.options_ = options
  }

  async register(): Promise<AuthenticationResponse> {
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      "Facebook does not support registration. Use authenticate instead."
    )
  }

  async authenticate(
    _data: AuthenticationInput,
    authIdentityService: AuthIdentityProviderService
  ): Promise<AuthenticationResponse> {
    const state = randomBytes(32).toString("hex")
    await authIdentityService.setState(state, { callback_url: this.options_.callbackUrl })

    const url = new URL(DIALOG_URL)
    url.searchParams.set("client_id", this.options_.clientId)
    url.searchParams.set("redirect_uri", this.options_.callbackUrl)
    url.searchParams.set("response_type", "code")
    url.searchParams.set("scope", "email,public_profile")
    url.searchParams.set("state", state)

    return { success: true, location: url.toString() }
  }

  async validateCallback(
    data: AuthenticationInput,
    authIdentityService: AuthIdentityProviderService
  ): Promise<AuthenticationResponse> {
    const { code, state, error } = data.query ?? {}
    if (error || !code || !state) {
      return { success: false, error: "Facebook sign-in was not completed" }
    }

    const saved = await authIdentityService.getState(state)
    if (!saved) {
      return { success: false, error: "No state provided, or session expired" }
    }

    const { clientId, clientSecret } = this.options_
    const tokenUrl = new URL(`${GRAPH_URL}/oauth/access_token`)
    tokenUrl.search = new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: String(saved.callback_url),
      code,
    }).toString()

    const tokenRes = await fetch(tokenUrl)
    const { access_token } = (await tokenRes.json()) as { access_token?: string }
    if (!tokenRes.ok || !access_token) {
      return { success: false, error: "Could not exchange the Facebook code" }
    }

    const meUrl = new URL(`${GRAPH_URL}/me`)
    meUrl.search = new URLSearchParams({
      fields: "id,name,email,first_name,last_name",
      access_token,
      appsecret_proof: createHmac("sha256", clientSecret).update(access_token).digest("hex"),
    }).toString()

    const meRes = await fetch(meUrl)
    const me = (await meRes.json()) as Record<string, string | undefined>
    if (!meRes.ok || !me.id) {
      return { success: false, error: "Could not read the Facebook profile" }
    }

    try {
      const authIdentity = await authIdentityService.retrieve({ entity_id: me.id })
      return { success: true, authIdentity }
    } catch (e) {
      if ((e as MedusaError).type !== MedusaError.Types.NOT_FOUND) {
        throw e
      }
    }

    const authIdentity = await authIdentityService.create({
      entity_id: me.id,
      user_metadata: {
        name: me.name,
        email: me.email,
        given_name: me.first_name,
        family_name: me.last_name,
      },
    })

    return { success: true, authIdentity }
  }
}
