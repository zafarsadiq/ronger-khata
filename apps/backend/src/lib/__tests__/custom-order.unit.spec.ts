import {
  readCustomOrderState,
  resolveCustomOrderState,
} from "../custom-order"

describe("resolveCustomOrderState", () => {
  it("starts in awaiting_payment when every custom item has an approved latest proof", () => {
    expect(resolveCustomOrderState(["approved", "approved"])).toBe(
      "awaiting_payment"
    )
  })

  it("stays in awaiting_proof when any latest proof is not approved", () => {
    expect(resolveCustomOrderState(["approved", "proof_ready"])).toBe(
      "awaiting_proof"
    )
  })

  it("stays in awaiting_proof when a custom item has no proof yet", () => {
    expect(resolveCustomOrderState(["approved", null])).toBe("awaiting_proof")
  })

  it("stays in awaiting_proof when an approval was superseded", () => {
    expect(resolveCustomOrderState(["superseded"])).toBe("awaiting_proof")
  })
})

describe("readCustomOrderState", () => {
  it("reads a valid state from order metadata", () => {
    expect(
      readCustomOrderState({ custom_order_state: "awaiting_proof" })
    ).toBe("awaiting_proof")
  })

  it("returns undefined for orders without custom state", () => {
    expect(readCustomOrderState({})).toBeUndefined()
    expect(readCustomOrderState({ custom_order_state: "unknown" })).toBeUndefined()
    expect(readCustomOrderState(null)).toBeUndefined()
  })
})
