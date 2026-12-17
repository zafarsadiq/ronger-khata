import FacebookAuthService from "../service"

const options = { clientId: "id", clientSecret: "secret", callbackUrl: "http://x/cb" }
const make = () => new (FacebookAuthService as any)({}, options) as FacebookAuthService

describe("FacebookAuthService", () => {
  it("redirects to Facebook with the saved state", async () => {
    const setState = jest.fn()
    const res = await make().authenticate({}, { setState } as any)
    const url = new URL(res.location!)

    expect(url.searchParams.get("redirect_uri")).toBe("http://x/cb")
    expect(url.searchParams.get("state")).toBe(setState.mock.calls[0][0])
  })

  it("rejects an unknown state", async () => {
    const res = await make().validateCallback(
      { query: { code: "c", state: "s" } },
      { getState: async () => null } as any
    )

    expect(res.success).toBe(false)
  })
})
