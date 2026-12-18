# Print-on-Demand Sticker Storefront --- Project Requirements

## 1. Project Overview

Develop a bilingual, mobile-responsive print-on-demand e-commerce
website for selling ready-made and custom-designed stickers.

The business will handle printing, production, packing, and delivery
in-house. Customers will be able to:

-   Browse and purchase pre-designed stickers.
-   Create custom sticker orders by uploading their own artwork.
-   Set the required sticker dimensions and see the dimensions in
    inches.
-   Review and approve a digital proof before paying for a custom order.
-   Track order and proof-review progress through their customer
    dashboard.
-   Submit feedback and communicate with the store team during proof
    preparation.

The platform will use **Medusa.js** for commerce and backend
functionality and **Next.js** for the storefront.

## 2. Design Reference and Functional Reference

### Visual design

Use the **VinylStatus-inspired screenshot supplied with the project brief** as the visual design reference for the storefront's layout, styling, colors, spacing, and presentation.

The live VinylStatus website is **not** a visual design reference. Do not reproduce its current website design, layout, branding, colors, typography, or visual components unless those elements are also present in the supplied screenshot.

Adapt the screenshot-inspired design to the store's own brand identity. Do not copy VinylStatus branding, text, or proprietary assets.

### Functionality

Use [VinylStatus](https://vinylstatus.com/) as a **functional reference only**. Study how its sticker-shopping and custom-order experience works, and use relevant functional patterns as inspiration. In particular, consider:

- Browsing and selecting different sticker formats.
- Choosing product options such as shape, finish, size, and quantity.
- Showing the price before the customer submits an order.
- Uploading customer artwork for a custom sticker order.
- Providing a digital proof for the customer to review before printing.
- Letting the customer request artwork/proof changes and approve the proof.
- Starting production only after proof approval.
- Presenting product information, ordering guidance, FAQs, and customer reviews.

Implement these capabilities according to the requirements in this document and the project's own business rules. Do not copy VinylStatus's visual design or assume that every feature on its website is required.

The interface must be fully responsive and usable on mobile, tablet, and desktop.

## 3. Product Catalogue

The store will contain two main product groups.

### 3.1 Pre-made Stickers

Pre-made stickers are designs supplied by the store. Customers can
browse products, select available product options, add them to the cart,
and proceed through the normal checkout process.

Requirements:

-   Each product must support product images, title, description, price,
    and available options.
-   Each product must support multiple searchable tags.
-   Customers must be able to search and discover pre-made stickers
    using those tags.
-   Category and tag browsing should be available in addition to general
    product search.
-   Pre-made products must follow the standard e-commerce checkout and
    order process.

### 3.2 Custom Stickers

Custom stickers are products for which customers upload their own
artwork. The customer selects the sticker type and dimensions, uploads
an artwork file, and submits the order for proof preparation.

The custom sticker options should follow the supplied design reference,
excluding decal products and QR-code stickers.

The initial custom product catalogue should include:

-   Die-cut stickers
-   Circle stickers
-   Holographic stickers
-   Rectangle stickers
-   Square stickers
-   Oval stickers
-   Rounded-corner stickers
-   Kiss-cut stickers
-   Sticker sheets
-   Bumper stickers
-   Custom magnets
-   Glitter stickers
-   Clear stickers

Decal products and QR-code stickers are excluded from the initial custom
product offering.

Each custom product may have its own available options, material/finish
choices, pricing rate, and validation rules. Product-specific options
should be configurable by the store administrator where practical.

## 4. Custom Artwork Upload and Sizing

The custom product flow must allow customers to upload their artwork and
specify the finished sticker size.

### Requirements

-   Provide an artwork upload control on the custom product
    configuration page.
-   Validate uploaded file types and file sizes. The accepted formats
    and limits should be configurable.
-   Display a preview of the uploaded artwork.
-   Allow the customer to resize the artwork using an interactive sizing
    control.
-   Display the current width and height in **inches** while the
    customer resizes the artwork.
-   Keep the displayed dimensions synchronized with the preview and the
    selected size.
-   Preserve the uploaded original artwork file.
-   Store the uploaded artwork against the relevant custom order line
    item as order item metadata, together with the selected dimensions
    and product options.
-   Make the artwork and its associated order details available to
    authorized administrators for proof preparation.

The interface should clearly communicate any minimum or maximum
dimensions and any product-specific sizing restrictions.

## 5. Area-Based Tiered Pricing

Custom sticker pricing will use **tiered, area-based pricing**. Each custom sticker product will have its own configurable pricing tiers, based on the artwork's total area in square inches.

### Pricing requirements

- The administrator must be able to configure pricing tiers separately for each custom sticker product.
- Each tier must define an area range in square inches and its corresponding price.
- The system must calculate the selected artwork area from its width and height in inches.
- The system must identify the applicable pricing tier based on the calculated area.
- The displayed price must update whenever the customer changes the artwork dimensions, quantity, product, or any other price-affecting option.
- The customer must see the applicable price before submitting the custom order for proof preparation.
- The system must validate that the selected area falls within a configured pricing tier. If it does not, the customer should be shown a clear message rather than an incorrect price.

**Area calculation:**

`Area (square inches) = Width (inches) × Height (inches)`

**Tier selection and pricing:**

`Applicable tier = The configured tier whose area range contains the calculated area`

`Line item price = Price returned by the applicable tier × Quantity`

The admin interface should make it possible to add, edit, remove, and reorder tiers, while preventing overlapping or invalid area ranges. Pricing tiers should be configured independently for each custom sticker product.

The exact tier boundaries and pricing values will be supplied by the store owner. The pricing model should support configurable area ranges and corresponding prices rather than relying on one universal price-per-square-inch rate.

If additional charges, minimum order values, quantity discounts, or rounding rules are introduced, these should be configurable and applied consistently. These rules are not yet defined and should be confirmed before implementation.

## 6. Custom Order and Proof Approval Workflow

The custom order workflow is a central requirement. Use the proof-review
concept demonstrated by VinylStatus as inspiration: the customer submits
artwork, the store prepares a digital proof, the customer requests
changes or approves it, and production begins only after approval.

Reference: [VinylStatus --- Custom
Stickers](https://vinylstatus.com/custom-stickers) and [VinylStatus ---
Ordering and Proof FAQ](https://vinylstatus.com/support/faq).

### 6.1 Cart and Checkout Rules

-   Pre-made sticker products can use the normal cart and checkout
    process.
-   A cart containing one or more custom sticker items (including a
    Mixed Cart) still goes through the regular checkout page to collect
    address and delivery details, but with **no payment option**. Placing
    the order creates a real **Custom Order** in the **Awaiting Proof**
    state, or directly in **Awaiting Payment** if every custom item's
    latest proof is already approved. Payment stays unpaid at placement.
-   When a customer submits a cart containing custom stickers, the
    system initiates the custom proof workflow instead of taking payment
    at cart checkout. The standard paid checkout path rejects such a cart
    so payment cannot bypass the proof-first lifecycle.
-   The uploaded artwork, dimensions, selected options, quantity, and
    calculated price must be retained with the relevant custom order
    item.
-   Once every custom item in the order has an approved latest proof,
    the order moves to **Awaiting Payment** and the customer pays the
    existing order from the order page. A proof revision before payment
    returns the order to Awaiting Proof; proof revisions are blocked once
    the order is paid.
-   If a cart contains both pre-made and custom items, the mixed-cart
    behavior must be consistent: the whole order is placed without
    payment and must not be paid until every custom item's latest proof
    is approved. The pre-made items remain associated with the same
    Custom Order.

The implementation must use explicit order states — **Awaiting Proof**,
**Awaiting Payment** and **paid** — rather than treating a proof-pending
submission as a paid order.

### 6.2 Customer Proof Review

After the customer submits a custom order:

1.  The custom order is created or saved in a pending-proof state.
2.  The uploaded artwork and order item metadata are made available in
    the admin dashboard.
3.  The store team prepares a proof and uploads it to the relevant order
    item.
4.  The customer receives an SMS and email notification that the proof
    is ready for review.
5.  The customer signs in and opens the order from the customer
    dashboard.
6.  The customer can view the uploaded proof and compare it with the
    requested artwork and dimensions.
7.  The customer can either submit feedback/request changes or approve
    the proof.

The proof should be displayed in a suitable preview interface. The
customer should be able to open or enlarge it for closer inspection.

### 6.3 Feedback and Revision Conversation

If the customer is not satisfied with the proof:

-   Provide a text area for the customer to describe the requested
    changes.
-   Save the feedback against the relevant order/proof.
-   Make the feedback visible to the administrator in the admin
    dashboard.
-   Allow the administrator to reply.
-   Display the administrator's reply in the customer's dashboard.
-   Maintain a chronological conversation or revision history so both
    parties can review previous feedback and replies.
-   Allow the administrator to upload a revised proof after making
    changes.
-   Notify the customer by SMS and email when a revised proof is
    available.

A new proof should be clearly identifiable as the latest version.
Previous proof versions and their related comments should remain
accessible to administrators for reference.

### 6.4 Proof Approval and Payment

-   Display an **Approve Proof** action when a proof is ready for
    customer review, including inline on the order page.
-   The customer must explicitly approve the latest proof version.
-   Record the approval against the customer, order, proof version, and
    approval timestamp.
-   Once every custom item's latest proof is approved, the order moves
    to **Awaiting Payment** and the customer is notified by email and SMS
    to pay the existing order from the order page. Payment uses the
    region's enabled payment providers and pays the full order total.
-   If the proof is revised after feedback before payment, the order
    returns to **Awaiting Proof** and the customer must approve the
    latest version before payment is enabled.
-   Once the order is paid, the proof, feedback and payment actions
    become read-only and uploading or revising a proof is blocked.
-   Production must not begin until the proof is approved and the order
    has been paid.

The system must prevent payment or production from proceeding on the
basis of an outdated proof approval.

### 6.5 Notifications

Send notifications for the following events:

-   A proof is uploaded and ready for customer review.
-   The administrator replies to customer feedback.
-   A revised proof is uploaded.
-   The customer approves a proof, where an administrator notification
    is useful.
-   The order status changes at important stages.

Email and SMS notification templates should be manageable and should
include a secure link to the relevant order or proof-review page.
Customers must be required to sign in before accessing protected order
information.

## 7. Customer Dashboard

Registered customers must have a dashboard where they can:

-   View their orders and order statuses.
-   Identify orders awaiting proof review.
-   Open and review uploaded proofs.
-   Submit feedback or change requests.
-   Read administrator replies.
-   View proof revision history.
-   Approve the latest proof.
-   Pay the order from the order page after every proof is approved.
-   View payment and delivery information for completed orders.

The proof-review experience should be straightforward on mobile devices
as well as desktop.

## 8. Admin Dashboard and Order Management

Administrators and authorized team members must be able to manage the
complete custom order workflow.

### Custom order management

-   View custom orders awaiting proof preparation.
-   Open the original artwork uploaded by the customer.
-   View the selected product, dimensions, quantity, options, and
    calculated price.
-   Upload a proof and associate it with the correct order item.
-   View customer feedback and the conversation history.
-   Reply to customer feedback.
-   Upload revised proof versions.
-   View whether the latest proof has been approved.
-   View the approval timestamp and relevant order status.
-   Identify orders that are ready for payment, production, or delivery.

### Product and pricing management

Administrators must be able to:

-   Create and manage pre-made and custom sticker products.
-   Configure the price per square inch for each custom product.
-   Manage product-specific options and available dimensions.
-   Add, edit, and remove tags for pre-made products.
-   Manage product descriptions, images, and catalogue categories.

### Access control

Only authorized administrators or staff should be able to access
customer-uploaded artwork, upload proofs, reply to feedback, and manage
order workflow statuses.

## 9. Bilingual Experience: Bangla and English

The storefront must support both **Bangla and English**.

### Language selection

-   Provide a visible language switcher.
-   When a visitor first loads the website, choose the initial language
    using the following priority:
    1.  If the visitor has previously selected a language, use that
        saved preference.
    2.  If no preference exists, use the visitor's location: Bangla for
        visitors in Bangladesh and English for visitors outside
        Bangladesh.
-   Allow visitors to change the language at any time.
-   Persist the visitor's language choice for future visits.
-   Do not override a saved language preference based on location.

### Translation requirements

-   All customer-facing interface text must be available in both
    languages.
-   This includes navigation, product information, product options,
    cart, checkout, account pages, proof-review pages, validation
    messages, notifications, and transactional emails/SMS where
    applicable.
-   The layout must support Bangla text without clipping, overflow, or
    broken alignment.
-   Product and other store content should support translated values
    where needed.

## 10. Customer Feedback and Reviews

Provide a customer feedback feature so customers can share their
experience with the store and its products.

At minimum:

-   Customers should be able to submit feedback or a review after an
    eligible purchase.
-   Feedback should be associated with the relevant customer and order
    or product.
-   Administrators should be able to view and manage submitted feedback.
-   The storefront should be able to display approved customer reviews
    or testimonials.

The proof-revision feedback conversation described in Section 6 is a
separate operational feature and must not be confused with public
product reviews.

## 11. Storefront Pages and Main Navigation

The storefront should include, at minimum:

-   Home page
-   Shop / all stickers page
-   Product category pages
-   Pre-made sticker product detail pages
-   Custom sticker product detail/configuration pages
-   Search results page
-   Cart
-   Checkout
-   Customer registration and login
-   Customer dashboard
-   Order detail and proof-review pages
-   About / contact pages
-   Customer feedback or reviews section
-   FAQ / help pages
-   Privacy policy, terms, and other required policy pages

The home page should prominently introduce the product categories and
make it easy to start either a pre-made or custom sticker order.

## 12. Technical Stack

-   **Commerce backend:** Medusa.js
-   **Storefront:** Next.js
-   **Responsive UI:** Mobile-first implementation, supporting mobile,
    tablet, and desktop.
-   **File storage:** Use a secure storage solution for customer artwork
    and proof files. Files must not be publicly accessible through
    guessable URLs.
-   **Notifications:** Integrate email and SMS providers for
    transactional notifications.
-   **Localization:** Implement Bangla and English throughout the
    storefront and customer-facing order workflow.

The custom proof workflow, order item metadata, approval records,
revision history, and order-state and payment restrictions must be
implemented in a way that integrates cleanly with Medusa's commerce and
order model. Any
required Medusa custom modules, workflows, API routes, or data models
should be identified during technical planning.

## 13. Security and Data Handling

-   Validate uploaded files on the server, not only in the browser.
-   Restrict upload types and file sizes.
-   Store original artwork and proof files securely.
-   Ensure customers can access only their own orders, artwork, proofs,
    and conversations.
-   Ensure only authorized staff can access administrative order tools.
-   Protect proof approval and checkout actions against unauthorized
    requests.
-   Keep an audit trail for proof uploads, revisions, customer feedback,
    administrator replies, approvals, and important status changes.

## 14. Key Acceptance Criteria

The project will be considered functionally complete when:

1.  Customers can browse and purchase pre-made stickers through the
    normal checkout flow.
2.  Pre-made stickers support searchable tags.
3.  Customers can configure custom sticker products and upload artwork.
4.  Customers can resize artwork and see the resulting dimensions in
    inches.
5.  Custom product prices are calculated from area using the product's
    configured per-square-inch rate.
6.  A cart containing custom sticker items is placed as a Custom Order
    without payment and cannot be paid before every custom item's latest
    proof is approved.
7.  The uploaded artwork and configuration are retained against the
    correct custom order item.
8.  Administrators can access the artwork, upload proofs, reply to
    feedback, and upload revised proofs.
9.  Customers receive email and SMS notifications when proofs or replies
    are ready.
10. Customers can review proofs, submit change requests, view replies,
    and approve the latest proof from their dashboard.
11. Approval of every latest proof moves the order to Awaiting Payment
    and lets the customer pay the existing order from the order page.
12. Production cannot begin until the latest proof is approved and
    payment is complete.
13. The storefront and customer workflow work in both Bangla and
    English.
14. The initial language follows the saved preference first, then
    location-based selection.
15. The storefront and all key workflows are responsive on mobile,
    tablet, and desktop.
16. Customers can submit general product/store feedback separately from
    proof-revision comments.

## 15. Items to Confirm Before Development

The following details are not specified yet and should be finalized
during discovery:

-   Which artwork file formats and maximum upload sizes will be
    supported?
-   What are the minimum and maximum dimensions for each custom sticker
    type?
-   Should the aspect ratio be locked by default when customers resize
    artwork?
-   How should irregular die-cut artwork area be calculated for pricing:
    bounding-box area or another agreed measurement?
-   Will there be a minimum billable area or minimum price per custom
    sticker?
-   Will quantity discounts, minimum quantities, or setup fees apply?
-   What should happen if a customer has both pre-made and custom
    products in the same cart after the proof is approved?
-   Can a customer edit or cancel a custom order while it is awaiting
    proof approval?
-   Which SMS and email providers will be used?
-   Which currency, payment gateways, delivery providers, and delivery
    regions will be supported?
-   Should customer reviews require administrator approval before
    publication?
-   Should the admin dashboard use Medusa's existing admin experience
    with custom extensions, or will a separate custom admin interface be
    required?

------------------------------------------------------------------------

**Visual design reference:** The VinylStatus-inspired screenshot supplied with the project brief. Use the screenshot for visual direction only.

**Functional reference:** [VinylStatus](https://vinylstatus.com/). Use the live website to understand relevant shopping, customization, proof-review, and approval functionality only—not its visual design.
