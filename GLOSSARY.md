# Ronger Khata

Bilingual (Bangla/English) print-on-demand sticker store in which customers upload artwork for custom stickers and approve a proof before production.

## Language

**Custom Sticker**:
A made-to-order sticker produced from the customer's artwork with customer-chosen size, quantity and options.
_Avoid_: Custom product, personalized item

**Ready-made Sticker**:
A pre-designed sticker that needs no proof and follows the normal paid checkout.
_Avoid_: Pre-made sticker

**Custom Order**:
An order containing at least one Custom Sticker. It is placed before proof approval and payment.
_Avoid_: Custom cart

**Proof Request**:
A submitted Custom Sticker configuration and artwork awaiting a proof from the store team.
_Avoid_: Proof ticket

**Proof**:
A versioned design the store team prepares for a Proof Request, which the customer reviews, comments on or approves.
_Avoid_: Mockup

**Proof Revision**:
A new Proof version prepared after the customer requests changes. It supersedes the earlier version and invalidates that version's approval.
_Avoid_: Redo

**Proof Approval**:
The customer's explicit acceptance of the latest Proof version. Only the latest version can be approved.
_Avoid_: Sign-off

**Feedback**:
The customer's written change request on a Proof, together with the store team's written replies.
_Avoid_: Comment

**Awaiting Proof**:
The state of a Custom Order whose Custom Stickers do not all yet have an approved Proof. The order exists without payment.
_Avoid_: Pending proof, pending approval

**Awaiting Payment**:
The state of a Custom Order once every Custom Sticker has an approved Proof and payment is due on the existing order.
_Avoid_: Pending payment

**Mixed Cart**:
A cart containing both Ready-made Stickers and Custom Stickers. It checks out as a Custom Order and defers all payment until every Custom Sticker's Proof is approved.
_Avoid_: Mixed order
