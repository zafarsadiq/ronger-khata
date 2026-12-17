# Custom orders are placed in Awaiting Proof before payment

Previously, checkout was blocked and payment collected only after every custom item's proof was approved. Carts containing any Custom Sticker (including a Mixed Cart) now skip payment at checkout and create their order immediately: in **Awaiting Proof**, or **Awaiting Payment** if every custom item's latest proof is already approved. The customer reviews proofs and pays the existing order from the order page once all proofs are approved.

Proof Approval is tied to the latest Proof version, so a Proof Revision before payment returns the order to Awaiting Proof; proof revisions are blocked after payment. Awaiting Proof orders do not expire automatically. This lets staff start proof review against a real order while keeping production and payment gated on approval.
