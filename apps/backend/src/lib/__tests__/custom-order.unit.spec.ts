import {
  buildOrderCustomStatusChangedPayload,
  customOrderPaymentRejection,
  isCapturedPayment,
  isCustomItem,
  proofRevisionOrderEffect,
  readCustomOrderState,
  resolveCustomOrderState,
  shouldEnterAwaitingPayment,
  shouldMarkCustomOrderPaid,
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

describe("shouldEnterAwaitingPayment", () => {
  it("moves an awaiting_proof order once every latest proof is approved", () => {
    expect(
      shouldEnterAwaitingPayment({
        currentState: "awaiting_proof",
        latestProofStatuses: ["approved", "approved"],
      })
    ).toBe(true)
  })

  it("keeps awaiting_proof while another custom item is unapproved", () => {
    expect(
      shouldEnterAwaitingPayment({
        currentState: "awaiting_proof",
        latestProofStatuses: ["approved", "proof_ready"],
      })
    ).toBe(false)
  })

  it("does not move an order already awaiting payment or paid", () => {
    expect(
      shouldEnterAwaitingPayment({
        currentState: "awaiting_payment",
        latestProofStatuses: ["approved"],
      })
    ).toBe(false)
    expect(
      shouldEnterAwaitingPayment({
        currentState: "paid",
        latestProofStatuses: ["approved"],
      })
    ).toBe(false)
    expect(
      shouldEnterAwaitingPayment({
        currentState: undefined,
        latestProofStatuses: ["approved"],
      })
    ).toBe(false)
  })
})

describe("proofRevisionOrderEffect", () => {
  it("rejects a Proof Revision on a paid order", () => {
    expect(proofRevisionOrderEffect("paid")).toBe("reject")
  })

  it("reverts an awaiting_payment order to awaiting_proof", () => {
    expect(proofRevisionOrderEffect("awaiting_payment")).toBe(
      "revert_to_awaiting_proof"
    )
  })

  it("leaves awaiting_proof and unlinked orders unchanged", () => {
    expect(proofRevisionOrderEffect("awaiting_proof")).toBe("unchanged")
    expect(proofRevisionOrderEffect(undefined)).toBe("unchanged")
  })
})

describe("customOrderPaymentRejection", () => {
  it("allows payment only in awaiting_payment with every proof approved", () => {
    expect(
      customOrderPaymentRejection({
        state: "awaiting_payment",
        hasCustomItems: true,
        allProofsApproved: true,
      })
    ).toBeNull()
  })

  it("rejects a custom order whose proofs are not approved with PROOFS_NOT_APPROVED", () => {
    expect(
      customOrderPaymentRejection({
        state: "awaiting_payment",
        hasCustomItems: true,
        allProofsApproved: false,
      })
    ).toBe("PROOFS_NOT_APPROVED")
    expect(
      customOrderPaymentRejection({
        state: "awaiting_proof",
        hasCustomItems: true,
        allProofsApproved: false,
      })
    ).toBe("PROOFS_NOT_APPROVED")
  })

  it("rejects payment outside awaiting_payment once proofs are approved", () => {
    expect(
      customOrderPaymentRejection({
        state: "awaiting_proof",
        hasCustomItems: true,
        allProofsApproved: true,
      })
    ).toBe("ORDER_NOT_AWAITING_PAYMENT")
    expect(
      customOrderPaymentRejection({
        state: "paid",
        hasCustomItems: true,
        allProofsApproved: true,
      })
    ).toBe("ORDER_NOT_AWAITING_PAYMENT")
  })

  it("rejects a ready-made order with ORDER_NOT_AWAITING_PAYMENT", () => {
    expect(
      customOrderPaymentRejection({
        state: undefined,
        hasCustomItems: false,
        allProofsApproved: false,
      })
    ).toBe("ORDER_NOT_AWAITING_PAYMENT")
  })
})

describe("isCustomItem", () => {
  it("accepts only the boolean custom flag written by the add-to-cart flow", () => {
    expect(isCustomItem({ metadata: { custom: true } })).toBe(true)
    expect(isCustomItem({ metadata: { custom: "true" } })).toBe(false)
    expect(isCustomItem({ metadata: { custom: 1 } })).toBe(false)
    expect(isCustomItem({ metadata: {} })).toBe(false)
    expect(isCustomItem({ metadata: null })).toBe(false)
    expect(isCustomItem(null)).toBe(false)
  })
})

describe("buildOrderCustomStatusChangedPayload", () => {
  it("builds the same payload shape for every emitter", () => {
    expect(
      buildOrderCustomStatusChangedPayload({
        order_id: "order_1",
        customer_id: "cus_1",
        custom_order_state: "awaiting_payment",
        previous_state: "awaiting_proof",
        proof_id: "proof_1",
        proof_request_id: "pr_1",
      })
    ).toEqual({
      order_id: "order_1",
      customer_id: "cus_1",
      custom_order_state: "awaiting_payment",
      previous_state: "awaiting_proof",
      proof_id: "proof_1",
      proof_request_id: "pr_1",
    })

    expect(
      buildOrderCustomStatusChangedPayload({
        order_id: "order_2",
        custom_order_state: "awaiting_payment",
      })
    ).toEqual({
      order_id: "order_2",
      customer_id: null,
      custom_order_state: "awaiting_payment",
      previous_state: null,
      proof_id: null,
      proof_request_id: null,
    })
  })
})

describe("shouldMarkCustomOrderPaid", () => {
  it("moves only an awaiting_payment order to paid", () => {
    expect(shouldMarkCustomOrderPaid("awaiting_payment")).toBe(true)
    expect(shouldMarkCustomOrderPaid("awaiting_proof")).toBe(false)
    expect(shouldMarkCustomOrderPaid("paid")).toBe(false)
    expect(shouldMarkCustomOrderPaid(undefined)).toBe(false)
  })
})

describe("isCapturedPayment", () => {
  it("treats a captured timestamp or a capture row as paid", () => {
    expect(isCapturedPayment({ captured_at: new Date() })).toBe(true)
    expect(isCapturedPayment({ captures: [{ id: "capt_1" }] })).toBe(true)
  })

  it("does not treat an authorized-only or missing payment as paid", () => {
    expect(isCapturedPayment({ captured_at: null, captures: [] })).toBe(false)
    expect(isCapturedPayment(null)).toBe(false)
    expect(isCapturedPayment(undefined)).toBe(false)
  })
})
