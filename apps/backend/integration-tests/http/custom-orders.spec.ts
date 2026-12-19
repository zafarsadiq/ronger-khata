import { medusaIntegrationTestRunner, TestEventUtils } from "@medusajs/test-utils"
import {
  ContainerRegistrationKeys,
  Modules,
  PaymentEvents,
  ProductStatus,
} from "@medusajs/framework/utils"
import {
  capturePaymentWorkflow,
  createApiKeysWorkflow,
  createCustomerAccountWorkflow,
  createProductsWorkflow,
  createRegionsWorkflow,
  createSalesChannelsWorkflow,
  createShippingOptionsWorkflow,
  createStockLocationsWorkflow,
  createStoresWorkflow,
  createTaxRegionsWorkflow,
  createUserAccountWorkflow,
  linkSalesChannelsToApiKeyWorkflow,
  linkSalesChannelsToStockLocationWorkflow,
} from "@medusajs/medusa/core-flows"
import {
  CUSTOM_CART_REQUIRES_DEFERRED_CHECKOUT,
  CUSTOM_ORDER_STATE_METADATA_KEY,
  ORDER_CUSTOM_STATUS_CHANGED_EVENT,
  ORDER_NOT_AWAITING_PAYMENT,
  ORDER_NOT_FOUND,
  PAYMENT_SESSION_NOT_FOUND,
  PROOFS_NOT_APPROVED,
  PROVIDER_NOT_ENABLED,
  PROOF_UPLOAD_BLOCKED_ORDER_PAID,
} from "../../src/lib/custom-order"
import { STICKER_MODULE } from "../../src/modules/sticker"
import StickerModuleService from "../../src/modules/sticker/service"
import { uploadFileWorkflow } from "../../src/workflows/upload-file"
import { uploadProofWorkflow } from "../../src/workflows/upload-proof"
import { upsertPricingRuleWorkflow } from "../../src/workflows/upsert-pricing-rule"

jest.setTimeout(120 * 1000)

type Fixtures = {
  container: any
  publishableKey: string
  regionId: string
  salesChannelId: string
  shippingOptionId: string
  customVariantId: string
  readyVariantId: string
  customerId: string
  customerEmail: string
  customerPhone: string
  customerPassword: string
  customerToken: string
  adminId: string
  adminEmail: string
  adminPassword: string
  adminToken: string
}

let f: Fixtures

const authHeaders = (token: string) => ({
  headers: {
    Authorization: `Bearer ${token}`,
    "x-publishable-api-key": f.publishableKey,
  },
})

const storeHeaders = (token?: string) => ({
  headers: {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    "x-publishable-api-key": f.publishableKey,
  },
})

medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    beforeAll(async () => {
      const container = getContainer()
      const query = container.resolve(ContainerRegistrationKeys.QUERY)
      const link = container.resolve(ContainerRegistrationKeys.LINK)
      const fulfillment = container.resolve(Modules.FULFILLMENT)
      const authService = container.resolve(Modules.AUTH)

      const {
        result: [salesChannel],
      } = await createSalesChannelsWorkflow(container).run({
        input: { salesChannelsData: [{ name: "Test sales channel" }] },
      })

      const {
        result: [apiKey],
      } = await createApiKeysWorkflow(container).run({
        input: {
          api_keys: [
            {
              title: "Test publishable key",
              type: "publishable",
              created_by: "",
            },
          ],
        },
      })

      await linkSalesChannelsToApiKeyWorkflow(container).run({
        input: { id: apiKey.id, add: [salesChannel.id] },
      })

      await createStoresWorkflow(container).run({
        input: {
          stores: [
            {
              name: "Test store",
              supported_currencies: [
                { currency_code: "usd", is_default: true },
              ],
              default_sales_channel_id: salesChannel.id,
            },
          ],
        },
      })

      const {
        result: [region],
      } = await createRegionsWorkflow(container).run({
        input: {
          regions: [
            {
              name: "United States",
              currency_code: "usd",
              countries: ["us"],
              payment_providers: ["pp_system_default"],
            },
          ],
        },
      })

      await createTaxRegionsWorkflow(container).run({
        input: [{ country_code: "us", provider_id: "tp_system" }],
      })

      const { data: profiles } = await query.graph({
        entity: "shipping_profile",
        fields: ["id"],
      })
      let shippingProfileId = profiles[0]?.id as string | undefined

      if (!shippingProfileId) {
        const created = await fulfillment.createShippingProfiles({
          name: "Default",
          type: "default",
        })
        shippingProfileId = created.id
      }

      const {
        result: [stockLocation],
      } = await createStockLocationsWorkflow(container).run({
        input: {
          locations: [
            {
              name: "Test warehouse",
              address: {
                city: "New York",
                country_code: "US",
                address_1: "1 Test St",
              },
            },
          ],
        },
      })

      await link.create({
        [Modules.STOCK_LOCATION]: { stock_location_id: stockLocation.id },
        [Modules.FULFILLMENT]: { fulfillment_provider_id: "manual_manual" },
      })

      const fulfillmentSet = await fulfillment.createFulfillmentSets({
        name: "Test delivery",
        type: "shipping",
        service_zones: [
          {
            name: "United States",
            geo_zones: [{ country_code: "us", type: "country" }],
          },
        ],
      })

      await link.create({
        [Modules.STOCK_LOCATION]: { stock_location_id: stockLocation.id },
        [Modules.FULFILLMENT]: { fulfillment_set_id: fulfillmentSet.id },
      })

      const {
        result: [shippingOption],
      } = await createShippingOptionsWorkflow(container).run({
        input: [
          {
            name: "Standard Shipping",
            price_type: "flat",
            provider_id: "manual_manual",
            service_zone_id: fulfillmentSet.service_zones[0].id,
            shipping_profile_id: shippingProfileId,
            type: {
              label: "Standard",
              description: "Ship in 2-3 days",
              code: "standard",
            },
            prices: [{ currency_code: "usd", amount: 10 }],
            rules: [
              { attribute: "enabled_in_store", value: "true", operator: "eq" },
              { attribute: "is_return", value: "false", operator: "eq" },
            ],
          },
        ],
      })

      await linkSalesChannelsToStockLocationWorkflow(container).run({
        input: { id: stockLocation.id, add: [salesChannel.id] },
      })

      const {
        result: [customProduct, readyProduct],
      } = await createProductsWorkflow(container).run({
        input: {
          products: [
            {
              title: "Printed vinyl",
              handle: "printed-vinyl",
              status: ProductStatus.PUBLISHED,
              shipping_profile_id: shippingProfileId,
              sales_channels: [{ id: salesChannel.id }],
              metadata: { custom_sticker: true },
              options: [{ title: "Type", values: ["Custom"] }],
              variants: [
                {
                  title: "Custom",
                  sku: "CUSTOM-PRINTED-VINYL",
                  options: { Type: "Custom" },
                  manage_inventory: false,
                  prices: [{ currency_code: "usd", amount: 1 }],
                },
              ],
            },
            {
              title: "Cat sticker",
              handle: "cat-sticker",
              status: ProductStatus.PUBLISHED,
              shipping_profile_id: shippingProfileId,
              sales_channels: [{ id: salesChannel.id }],
              options: [{ title: "Size", values: ["3 inch"] }],
              variants: [
                {
                  title: "3 inch",
                  sku: "READY-CAT",
                  options: { Size: "3 inch" },
                  manage_inventory: false,
                  prices: [{ currency_code: "usd", amount: 10 }],
                },
              ],
            },
          ],
        },
      })

      await upsertPricingRuleWorkflow(container).run({
        input: {
          category_id: null,
          rate_per_sq_in: 2,
          tiers: [{ min_qty: 1, max_qty: null, discount_pct: 0 }],
        },
      })

      const customerEmail = "customer@test.com"
      const customerPhone = "+8801700000000"
      const customerPassword = "customerpass"
      const customerAuth = await authService.register("emailpass", {
        url: "/auth/customer/emailpass/register",
        headers: {},
        query: {},
        body: { email: customerEmail, password: customerPassword },
        protocol: "http",
      } as any)

      const { result: customer } = await createCustomerAccountWorkflow(
        container
      ).run({
        input: {
          authIdentityId: customerAuth.authIdentity!.id,
          customerData: {
            email: customerEmail,
            phone: customerPhone,
            first_name: "Test",
            last_name: "Customer",
            metadata: { locale: "en" },
          },
        },
      })

      const adminEmail = "admin@test.com"
      const adminPassword = "adminpass"
      const adminAuth = await authService.register("emailpass", {
        url: "/auth/user/emailpass/register",
        headers: {},
        query: {},
        body: { email: adminEmail, password: adminPassword },
        protocol: "http",
      } as any)

      const { result: admin } = await createUserAccountWorkflow(container).run({
        input: {
          authIdentityId: adminAuth.authIdentity!.id,
          userData: {
            email: adminEmail,
            first_name: "Test",
            last_name: "Admin",
          },
        },
      })

      const { data: customerLogin } = await api.post(
        "/auth/customer/emailpass",
        { email: customerEmail, password: customerPassword }
      )
      const { data: adminLogin } = await api.post("/auth/user/emailpass", {
        email: adminEmail,
        password: adminPassword,
      })

      f = {
        container,
        publishableKey: apiKey.token,
        regionId: region.id,
        salesChannelId: salesChannel.id,
        shippingOptionId: shippingOption.id,
        customVariantId: customProduct.variants[0].id,
        readyVariantId: readyProduct.variants[0].id,
        customerId: customer.id,
        customerEmail,
        customerPhone,
        customerPassword,
        customerToken: customerLogin.token,
        adminId: admin.id,
        adminEmail,
        adminPassword,
        adminToken: adminLogin.token,
      }
    })

    async function uploadArtwork() {
      const { result } = await uploadFileWorkflow(f.container).run({
        input: {
          scope: "artwork",
          owner_id: f.customerId,
          filename: "artwork.png",
          mime_type: "image/png",
          size: 4,
          content: Buffer.from("test").toString("base64"),
        },
      })

      return result.key as string
    }

    async function createCart(items?: Array<{ variant_id: string; quantity: number }>) {
      const res = await api.post(
        "/store/carts",
        {
          region_id: f.regionId,
          sales_channel_id: f.salesChannelId,
          email: f.customerEmail,
          shipping_address: {
            first_name: "Test",
            last_name: "Customer",
            address_1: "1 Test St",
            city: "New York",
            country_code: "us",
            postal_code: "10001",
          },
          items,
        },
        storeHeaders(f.customerToken)
      )

      return res.data.cart
    }

    async function addShipping(cartId: string) {
      await api.post(
        `/store/carts/${cartId}/shipping-methods`,
        { option_id: f.shippingOptionId },
        storeHeaders(f.customerToken)
      )
    }

    async function addCustomItem(cartId: string) {
      const artworkKey = await uploadArtwork()
      const res = await api.post(
        "/store/custom-stickers/cart-items",
        {
          cart_id: cartId,
          variant_id: f.customVariantId,
          width_in: 3,
          height_in: 4,
          quantity: 2,
          artwork_key: artworkKey,
          artwork_filename: "artwork.png",
          options: {},
        },
        authHeaders(f.customerToken)
      )

      return res.data as { proof_request_id: string; quote: any }
    }

    async function uploadProofFile() {
      const { result } = await uploadFileWorkflow(f.container).run({
        input: {
          scope: "proof",
          owner_id: f.adminId,
          filename: "proof.png",
          mime_type: "image/png",
          size: 5,
          content: Buffer.from("proof").toString("base64"),
        },
      })

      return result.key as string
    }

    async function uploadProofVersion(proofRequestId: string) {
      const fileKey = await uploadProofFile()
      const { result } = await uploadProofWorkflow(f.container).run({
        input: {
          proof_request_id: proofRequestId,
          file_key: fileKey,
          staff_id: f.adminId,
        },
      })

      return result as {
        id: string
        version: number
        proof_request_id: string
      }
    }

    async function approveProof(proofId: string) {
      return api.post(
        `/store/proofs/${proofId}/approve`,
        {},
        authHeaders(f.customerToken)
      )
    }

    async function completeCustomCart(cartId: string) {
      return api.post(
        "/store/custom-stickers/complete-cart",
        { cart_id: cartId },
        authHeaders(f.customerToken)
      )
    }

    async function getOrderState(orderId: string) {
      const res = await api.get(
        `/store/orders/${orderId}`,
        storeHeaders(f.customerToken)
      )

      return res.data.order.metadata?.[CUSTOM_ORDER_STATE_METADATA_KEY]
    }

    function waitForStatusChanged() {
      const eventBus = f.container.resolve(Modules.EVENT_BUS)

      return new Promise<any>((resolve) => {
        const listener = (event: any) => {
          eventBus.eventEmitter_.removeListener(
            ORDER_CUSTOM_STATUS_CHANGED_EVENT,
            listener
          )
          resolve(event)
        }
        eventBus.eventEmitter_.on(ORDER_CUSTOM_STATUS_CHANGED_EVENT, listener)
      })
    }

    function waitForStatusChangedTo(state: string) {
      const eventBus = f.container.resolve(Modules.EVENT_BUS)

      return new Promise<any>((resolve) => {
        const listener = (event: any) => {
          if (event?.data?.custom_order_state !== state) {
            return
          }
          eventBus.eventEmitter_.removeListener(
            ORDER_CUSTOM_STATUS_CHANGED_EVENT,
            listener
          )
          resolve(event)
        }
        eventBus.eventEmitter_.on(ORDER_CUSTOM_STATUS_CHANGED_EVENT, listener)
      })
    }

    async function createAwaitingPaymentOrder() {
      const cart = await createCart()
      await addShipping(cart.id)
      const custom = await addCustomItem(cart.id)
      const proof = await uploadProofVersion(custom.proof_request_id)
      const approve = await approveProof(proof.id)
      expect(approve.status).toBe(200)

      const placed = await completeCustomCart(cart.id)
      expect(placed.status).toBe(200)
      const order = placed.data.order
      expect(order.metadata?.[CUSTOM_ORDER_STATE_METADATA_KEY]).toBe(
        "awaiting_payment"
      )

      return { order, custom, proof }
    }

    it("completes a ready-made-only cart through the standard paid checkout unchanged", async () => {
      const cart = await createCart([
        { variant_id: f.readyVariantId, quantity: 1 },
      ])
      await addShipping(cart.id)

      const { data: collectionData } = await api.post(
        "/store/payment-collections",
        { cart_id: cart.id },
        storeHeaders(f.customerToken)
      )
      const collectionId = collectionData.payment_collection.id

      await api.post(
        `/store/payment-collections/${collectionId}/payment-sessions`,
        { provider_id: "pp_system_default" },
        storeHeaders(f.customerToken)
      )

      const res = await api.post(
        `/store/carts/${cart.id}/complete`,
        {},
        storeHeaders(f.customerToken)
      )

      expect(res.status).toBe(200)
      expect(res.data.type).toBe("order")
      expect(res.data.order.metadata?.[CUSTOM_ORDER_STATE_METADATA_KEY]).toBeUndefined()
    })

    it("places a custom cart without payment in awaiting_proof and links the proof request", async () => {
      const cart = await createCart()
      await addShipping(cart.id)
      const custom = await addCustomItem(cart.id)

      const res = await api.post(
        "/store/custom-stickers/complete-cart",
        { cart_id: cart.id },
        authHeaders(f.customerToken)
      )

      expect(res.status).toBe(200)
      expect(res.data.type).toBe("order")
      const order = res.data.order
      expect(order.metadata[CUSTOM_ORDER_STATE_METADATA_KEY]).toBe("awaiting_proof")
      expect(order.payment_status).not.toBe("paid")
      expect(order.items).toHaveLength(1)
      expect(order.items[0].metadata).toMatchObject({
        custom: true,
        proof_request_id: custom.proof_request_id,
        width_in: 3,
        height_in: 4,
        options: expect.any(Object),
      })
      expect(order.items[0].metadata.artwork_key).toContain(
        `artwork/${f.customerId}/`
      )
      expect(order.items[0].quantity).toBe(2)
      expect(Number(order.items[0].unit_price)).toBeGreaterThan(0)

      const proofsRes = await api.get(
        "/store/proofs",
        authHeaders(f.customerToken)
      )
      const proofRequest = proofsRes.data.proof_requests.find(
        (pr: any) => pr.id === custom.proof_request_id
      )
      expect(proofRequest.order_id).toBe(order.id)

      const stickerService: StickerModuleService = f.container.resolve(
        STICKER_MODULE
      )
      const audits = await stickerService.listAuditLogs({
        entity_id: custom.proof_request_id,
      })
      expect(audits.some((a) => a.action === "order_placed")).toBe(true)
      expect(audits.some((a) => a.action === "paid")).toBe(false)

      const storeOrder = await api.get(
        `/store/orders/${order.id}`,
        storeHeaders(f.customerToken)
      )
      expect(
        storeOrder.data.order.metadata[CUSTOM_ORDER_STATE_METADATA_KEY]
      ).toBe("awaiting_proof")

      const adminOrder = await api.get(`/admin/orders/${order.id}`, {
        headers: { Authorization: `Bearer ${f.adminToken}` },
      })
      expect(
        adminOrder.data.order.metadata[CUSTOM_ORDER_STATE_METADATA_KEY]
      ).toBe("awaiting_proof")
    })

    it("places a mixed cart as one order without payment", async () => {
      const cart = await createCart([
        { variant_id: f.readyVariantId, quantity: 1 },
      ])
      await addShipping(cart.id)
      await addCustomItem(cart.id)

      const res = await api.post(
        "/store/custom-stickers/complete-cart",
        { cart_id: cart.id },
        authHeaders(f.customerToken)
      )

      expect(res.status).toBe(200)
      const order = res.data.order
      expect(order.metadata[CUSTOM_ORDER_STATE_METADATA_KEY]).toBe("awaiting_proof")
      expect(order.items).toHaveLength(2)
      expect(
        order.items.some((item: any) => item.metadata?.custom === true)
      ).toBe(true)
      expect(
        order.items.some((item: any) => !item.metadata?.custom)
      ).toBe(true)
    })

    it("creates the order in awaiting_payment when the latest proof is already approved", async () => {
      const cart = await createCart()
      await addShipping(cart.id)
      const custom = await addCustomItem(cart.id)

      const { result: proofFile } = await uploadFileWorkflow(f.container).run({
        input: {
          scope: "proof",
          owner_id: f.adminId,
          filename: "proof.png",
          mime_type: "image/png",
          size: 4,
          content: Buffer.from("proof").toString("base64"),
        },
      })
      const { result: proof } = await uploadProofWorkflow(f.container).run({
        input: {
          proof_request_id: custom.proof_request_id,
          file_key: proofFile.key,
          staff_id: f.adminId,
        },
      })

      await api.post(
        `/store/proofs/${proof.id}/approve`,
        {},
        authHeaders(f.customerToken)
      )

      const eventBus = f.container.resolve(Modules.EVENT_BUS)
      const statusChanged = new Promise<any>((resolve) => {
        const listener = (event: any) => {
          eventBus.eventEmitter_.removeListener(
            ORDER_CUSTOM_STATUS_CHANGED_EVENT,
            listener
          )
          resolve(event)
        }
        eventBus.eventEmitter_.on(
          ORDER_CUSTOM_STATUS_CHANGED_EVENT,
          listener
        )
      })

      const res = await api.post(
        "/store/custom-stickers/complete-cart",
        { cart_id: cart.id },
        authHeaders(f.customerToken)
      )

      expect(res.status).toBe(200)
      const order = res.data.order
      expect(order.metadata[CUSTOM_ORDER_STATE_METADATA_KEY]).toBe(
        "awaiting_payment"
      )

      const event = await statusChanged
      expect(event.data).toEqual({
        order_id: order.id,
        customer_id: f.customerId,
        custom_order_state: "awaiting_payment",
        previous_state: null,
        proof_id: null,
        proof_request_id: null,
      })
    })

    it("rejects completing a custom cart through the standard paid complete-cart path", async () => {
      const cart = await createCart()
      await addShipping(cart.id)
      await addCustomItem(cart.id)

      const res = await api
        .post(
          `/store/carts/${cart.id}/complete`,
          {},
          { ...storeHeaders(f.customerToken), validateStatus: () => true }
        )

      expect(res.status).toBe(400)
      expect(res.data.message).toBe(CUSTOM_CART_REQUIRES_DEFERRED_CHECKOUT)
    })

    it("sets the initial custom state for a custom order placed outside the deferred checkout flow", async () => {
      const orderService = f.container.resolve(Modules.ORDER) as any
      const eventBus = f.container.resolve(Modules.EVENT_BUS)
      const stickerService: StickerModuleService = f.container.resolve(
        STICKER_MODULE
      )

      async function emitPlaced(orderId: string) {
        const subscribersDone = TestEventUtils.waitSubscribersExecution(
          "order.placed",
          eventBus
        )
        await eventBus.emit({ name: "order.placed", data: { id: orderId } })
        await subscribersDone
      }

      async function placeRawOrder(
        items: Array<Record<string, unknown>>,
        metadata: Record<string, unknown>
      ) {
        const created = await orderService.createOrders({
          region_id: f.regionId,
          customer_id: f.customerId,
          currency_code: "usd",
          email: f.customerEmail,
          status: "pending",
          items,
          metadata,
        })
        return Array.isArray(created) ? created[0] : created
      }

      // Custom order with an unapproved proof -> awaiting_proof.
      const cart = await createCart()
      await addShipping(cart.id)
      const custom = await addCustomItem(cart.id)
      const customOrder = await placeRawOrder(
        [
          {
            title: "Printed vinyl",
            quantity: 2,
            unit_price: 10,
            metadata: {
              custom: true,
              proof_request_id: custom.proof_request_id,
            },
          },
        ],
        {}
      )
      await emitPlaced(customOrder.id)

      expect(await getOrderState(customOrder.id)).toBe("awaiting_proof")
      const [linked] = await stickerService.listProofRequests({
        id: custom.proof_request_id,
      })
      expect(linked.order_id).toBe(customOrder.id)
      const placedAudits = await stickerService.listAuditLogs({
        entity_id: custom.proof_request_id,
      })
      expect(
        placedAudits.find((a) => a.action === "order_placed")?.data
      ).toMatchObject({
        order_id: customOrder.id,
        custom_order_state: "awaiting_proof",
      })

      // Custom order whose latest proof is already approved -> awaiting_payment.
      const approvedCart = await createCart()
      await addShipping(approvedCart.id)
      const approvedCustom = await addCustomItem(approvedCart.id)
      const approvedProof = await uploadProofVersion(
        approvedCustom.proof_request_id
      )
      expect((await approveProof(approvedProof.id)).status).toBe(200)
      const payableOrder = await placeRawOrder(
        [
          {
            title: "Printed vinyl",
            quantity: 2,
            unit_price: 10,
            metadata: {
              custom: true,
              proof_request_id: approvedCustom.proof_request_id,
            },
          },
        ],
        {}
      )
      await emitPlaced(payableOrder.id)
      expect(await getOrderState(payableOrder.id)).toBe("awaiting_payment")

      // An existing state is never overwritten by the safety net.
      const existingStateOrder = await placeRawOrder(
        [
          {
            title: "Printed vinyl",
            quantity: 2,
            unit_price: 10,
            metadata: {
              custom: true,
              proof_request_id: approvedCustom.proof_request_id,
            },
          },
        ],
        { [CUSTOM_ORDER_STATE_METADATA_KEY]: "awaiting_proof" }
      )
      await emitPlaced(existingStateOrder.id)
      expect(await getOrderState(existingStateOrder.id)).toBe(
        "awaiting_proof"
      )

      // Ready-made orders stay stateless.
      const readyOrder = await placeRawOrder(
        [
          {
            title: "Cat sticker",
            quantity: 1,
            unit_price: 10,
            metadata: {},
          },
        ],
        {}
      )
      await emitPlaced(readyOrder.id)
      expect(await getOrderState(readyOrder.id)).toBeUndefined()
    })

    it("moves the linked order to awaiting_payment when the last custom item's proof is approved", async () => {
      const cart = await createCart()
      await addShipping(cart.id)
      const first = await addCustomItem(cart.id)
      const second = await addCustomItem(cart.id)

      const placed = await completeCustomCart(cart.id)
      expect(placed.status).toBe(200)
      const order = placed.data.order
      expect(order.metadata[CUSTOM_ORDER_STATE_METADATA_KEY]).toBe(
        "awaiting_proof"
      )

      const firstProof = await uploadProofVersion(first.proof_request_id)
      const secondProof = await uploadProofVersion(second.proof_request_id)
      const stickerService: StickerModuleService = f.container.resolve(
        STICKER_MODULE
      )

      // Approving one of several custom items leaves the order in awaiting_proof.
      const approveFirst = await approveProof(firstProof.id)
      expect(approveFirst.status).toBe(200)
      expect(await getOrderState(order.id)).toBe("awaiting_proof")
      expect(
        await stickerService.listAuditLogs({
          entity: "order",
          entity_id: order.id,
        })
      ).toHaveLength(0)

      // Approving the last outstanding item moves the order and emits the event.
      const eventPromise = waitForStatusChanged()
      const approveSecond = await approveProof(secondProof.id)
      expect(approveSecond.status).toBe(200)
      expect(await getOrderState(order.id)).toBe("awaiting_payment")

      const event = await eventPromise
      expect(event.data).toEqual({
        order_id: order.id,
        customer_id: f.customerId,
        custom_order_state: "awaiting_payment",
        previous_state: "awaiting_proof",
        proof_id: secondProof.id,
        proof_request_id: second.proof_request_id,
      })

      const orderAudits = await stickerService.listAuditLogs({
        entity: "order",
        entity_id: order.id,
      })
      expect(orderAudits).toHaveLength(1)
      expect(orderAudits[0].action).toBe("status_changed")
      expect(orderAudits[0].data).toMatchObject({
        from: "awaiting_proof",
        to: "awaiting_payment",
      })

      // Placement audit stays distinct from status changes and payment.
      const placementAudits = await stickerService.listAuditLogs({
        entity_id: first.proof_request_id,
      })
      expect(placementAudits.some((a) => a.action === "order_placed")).toBe(
        true
      )
      expect(placementAudits.some((a) => a.action === "paid")).toBe(false)

      // Repeat approval keeps the order and does not emit or audit again.
      const approveAgain = await approveProof(secondProof.id)
      expect(approveAgain.status).toBe(200)
      expect(await getOrderState(order.id)).toBe("awaiting_payment")
      await new Promise((resolve) => setTimeout(resolve, 300))
      expect(
        await stickerService.listAuditLogs({
          entity: "order",
          entity_id: order.id,
        })
      ).toHaveLength(1)
    })

    it("changes no order when approving a proof while the item is still in a cart", async () => {
      const cart = await createCart()
      await addShipping(cart.id)
      const custom = await addCustomItem(cart.id)
      const proof = await uploadProofVersion(custom.proof_request_id)

      const approve = await approveProof(proof.id)
      expect(approve.status).toBe(200)

      const proofsRes = await api.get(
        "/store/proofs",
        authHeaders(f.customerToken)
      )
      const request = proofsRes.data.proof_requests.find(
        (pr: any) => pr.id === custom.proof_request_id
      )
      expect(request.order_id).toBeNull()
      expect(request.status).toBe("approved")

      // The order later picks up awaiting_payment at creation.
      const placed = await completeCustomCart(cart.id)
      expect(placed.status).toBe(200)
      expect(placed.data.order.metadata[CUSTOM_ORDER_STATE_METADATA_KEY]).toBe(
        "awaiting_payment"
      )
    })

    it("notifies email and SMS with the order link on approval and not on repeat approval", async () => {
      const cart = await createCart()
      await addShipping(cart.id)
      const custom = await addCustomItem(cart.id)
      const placed = await completeCustomCart(cart.id)
      expect(placed.status).toBe(200)
      const order = placed.data.order
      const proof = await uploadProofVersion(custom.proof_request_id)

      const eventBus = f.container.resolve(Modules.EVENT_BUS)
      const subscribersDone = TestEventUtils.waitSubscribersExecution(
        ORDER_CUSTOM_STATUS_CHANGED_EVENT,
        eventBus
      )
      const approve = await approveProof(proof.id)
      expect(approve.status).toBe(200)
      await subscribersDone

      const expectedLink = `${
        process.env.STOREFRONT_URL ?? "http://localhost:8000"
      }/account/orders/details/${order.id}`
      const notificationService = f.container.resolve(Modules.NOTIFICATION) as any

      const emailRows = await notificationService.listNotifications({
        to: f.customerEmail,
      })
      const smsRows = await notificationService.listNotifications({
        to: f.customerPhone,
      })

      const email = emailRows.find(
        (n: any) => n.template === "order-awaiting-payment-en"
      )
      const sms = smsRows.find(
        (n: any) => n.template === "order-awaiting-payment-en"
      )
      expect(email).toMatchObject({
        channel: "email",
        data: { link: expectedLink, order_id: order.id },
      })
      expect(sms).toMatchObject({
        channel: "sms",
        data: { link: expectedLink, order_id: order.id },
      })
      expect(email.idempotency_key).toContain(order.id)
      expect(sms.idempotency_key).toContain(order.id)

      // Repeat approval does not resend the notification.
      const repeat = await approveProof(proof.id)
      expect(repeat.status).toBe(200)
      await new Promise((resolve) => setTimeout(resolve, 300))
      const emailAfter = await notificationService.listNotifications({
        to: f.customerEmail,
      })
      const smsAfter = await notificationService.listNotifications({
        to: f.customerPhone,
      })
      expect(
        emailAfter.filter(
          (n: any) => n.template === "order-awaiting-payment-en"
        )
      ).toHaveLength(1)
      expect(
        smsAfter.filter(
          (n: any) => n.template === "order-awaiting-payment-en"
        )
      ).toHaveLength(1)
    })

    it("notifies email and SMS when the order is created already in awaiting_payment", async () => {
      const cart = await createCart()
      await addShipping(cart.id)
      const custom = await addCustomItem(cart.id)
      const proof = await uploadProofVersion(custom.proof_request_id)
      const approve = await approveProof(proof.id)
      expect(approve.status).toBe(200)

      const eventBus = f.container.resolve(Modules.EVENT_BUS)
      const subscribersDone = TestEventUtils.waitSubscribersExecution(
        ORDER_CUSTOM_STATUS_CHANGED_EVENT,
        eventBus
      )
      const placed = await completeCustomCart(cart.id)
      await subscribersDone
      expect(placed.status).toBe(200)
      const order = placed.data.order
      expect(order.metadata[CUSTOM_ORDER_STATE_METADATA_KEY]).toBe(
        "awaiting_payment"
      )

      const expectedLink = `${
        process.env.STOREFRONT_URL ?? "http://localhost:8000"
      }/account/orders/details/${order.id}`
      const notificationService = f.container.resolve(Modules.NOTIFICATION) as any
      const emailRows = await notificationService.listNotifications({
        to: f.customerEmail,
      })
      const smsRows = await notificationService.listNotifications({
        to: f.customerPhone,
      })

      expect(
        emailRows.some(
          (n: any) =>
            n.channel === "email" &&
            n.template === "order-awaiting-payment-en" &&
            n.data?.link === expectedLink
        )
      ).toBe(true)
      expect(
        smsRows.some(
          (n: any) =>
            n.channel === "sms" &&
            n.template === "order-awaiting-payment-en" &&
            n.data?.link === expectedLink
        )
      ).toBe(true)
    })

    it("returns an awaiting_payment order to awaiting_proof on a proof revision and invalidates the old approval", async () => {
      const cart = await createCart()
      await addShipping(cart.id)
      const custom = await addCustomItem(cart.id)
      const placed = await completeCustomCart(cart.id)
      expect(placed.status).toBe(200)
      const order = placed.data.order
      const firstProof = await uploadProofVersion(custom.proof_request_id)

      const approvedEvent = waitForStatusChanged()
      const approve = await approveProof(firstProof.id)
      expect(approve.status).toBe(200)
      await approvedEvent
      expect(await getOrderState(order.id)).toBe("awaiting_payment")

      const fileKey = await uploadProofFile()
      const revisedEvent = waitForStatusChanged()
      const revised = await api.post(
        `/admin/proofs/${custom.proof_request_id}/versions`,
        { file_key: fileKey },
        { headers: { Authorization: `Bearer ${f.adminToken}` } }
      )
      expect(revised.status).toBe(201)
      const secondProof = revised.data.proof
      expect(secondProof.version).toBe(2)

      expect(await getOrderState(order.id)).toBe("awaiting_proof")
      const event = await revisedEvent
      expect(event.data).toEqual({
        order_id: order.id,
        customer_id: f.customerId,
        custom_order_state: "awaiting_proof",
        previous_state: "awaiting_payment",
        proof_id: secondProof.id,
        proof_request_id: custom.proof_request_id,
      })

      // The previous approval no longer counts: the old version is superseded.
      const proofsRes = await api.get(
        "/store/proofs",
        authHeaders(f.customerToken)
      )
      const request = proofsRes.data.proof_requests.find(
        (pr: any) => pr.id === custom.proof_request_id
      )
      expect(request.status).toBe("proof_ready")
      const oldVersion = request.proofs.find(
        (p: any) => p.id === firstProof.id
      )
      expect(oldVersion.status).toBe("superseded")
      expect(oldVersion.is_latest).toBe(false)

      const staleApprove = await api.post(
        `/store/proofs/${firstProof.id}/approve`,
        {},
        { ...authHeaders(f.customerToken), validateStatus: () => true }
      )
      expect(staleApprove.status).toBe(409)

      const stickerService: StickerModuleService = f.container.resolve(
        STICKER_MODULE
      )
      const orderAudits = await stickerService.listAuditLogs({
        entity: "order",
        entity_id: order.id,
      })
      expect(orderAudits).toHaveLength(2)
      expect(
        orderAudits.some(
          (a) => (a.data as Record<string, unknown>)?.to === "awaiting_proof"
        )
      ).toBe(true)

      // Approving the new version moves the order back to awaiting_payment.
      const reapprovedEvent = waitForStatusChanged()
      const reapprove = await approveProof(secondProof.id)
      expect(reapprove.status).toBe(200)
      await reapprovedEvent
      expect(await getOrderState(order.id)).toBe("awaiting_payment")
    })

    it("rejects uploading or revising a proof once the order is paid", async () => {
      const cart = await createCart()
      await addShipping(cart.id)
      const custom = await addCustomItem(cart.id)
      const placed = await completeCustomCart(cart.id)
      expect(placed.status).toBe(200)
      const order = placed.data.order
      const firstProof = await uploadProofVersion(custom.proof_request_id)

      const orderService = f.container.resolve(Modules.ORDER) as any
      await orderService.updateOrders(order.id, {
        metadata: {
          ...(order.metadata ?? {}),
          [CUSTOM_ORDER_STATE_METADATA_KEY]: "paid",
        },
      })

      const fileKey = await uploadProofFile()
      const revise = await api.post(
        `/admin/proofs/${custom.proof_request_id}/versions`,
        { file_key: fileKey },
        {
          headers: { Authorization: `Bearer ${f.adminToken}` },
          validateStatus: () => true,
        }
      )
      expect(revise.status).toBe(400)
      expect(revise.data.message).toBe(PROOF_UPLOAD_BLOCKED_ORDER_PAID)

      const proofsRes = await api.get(
        "/store/proofs",
        authHeaders(f.customerToken)
      )
      const request = proofsRes.data.proof_requests.find(
        (pr: any) => pr.id === custom.proof_request_id
      )
      expect(request.proofs).toHaveLength(1)
      expect(request.proofs[0].id).toBe(firstProof.id)

      // A first proof upload on a paid order is rejected too.
      const otherCart = await createCart()
      await addShipping(otherCart.id)
      const otherCustom = await addCustomItem(otherCart.id)
      const otherPlaced = await completeCustomCart(otherCart.id)
      expect(otherPlaced.status).toBe(200)
      await orderService.updateOrders(otherPlaced.data.order.id, {
        metadata: {
          ...(otherPlaced.data.order.metadata ?? {}),
          [CUSTOM_ORDER_STATE_METADATA_KEY]: "paid",
        },
      })

      const firstUpload = await api.post(
        `/admin/proofs/${otherCustom.proof_request_id}/versions`,
        { file_key: fileKey },
        {
          headers: { Authorization: `Bearer ${f.adminToken}` },
          validateStatus: () => true,
        }
      )
      expect(firstUpload.status).toBe(400)
      expect(firstUpload.data.message).toBe(PROOF_UPLOAD_BLOCKED_ORDER_PAID)
      expect(await getOrderState(otherPlaced.data.order.id)).toBe("paid")
    })

    it("filters admin proof requests by order_id", async () => {
      const firstCart = await createCart()
      await addShipping(firstCart.id)
      const firstCustom = await addCustomItem(firstCart.id)
      const firstPlaced = await completeCustomCart(firstCart.id)
      expect(firstPlaced.status).toBe(200)
      const firstOrder = firstPlaced.data.order

      const secondCart = await createCart()
      await addShipping(secondCart.id)
      const secondCustom = await addCustomItem(secondCart.id)
      const secondPlaced = await completeCustomCart(secondCart.id)
      expect(secondPlaced.status).toBe(200)

      const filtered = await api.get(
        `/admin/proofs?order_id=${firstOrder.id}`,
        { headers: { Authorization: `Bearer ${f.adminToken}` } }
      )
      expect(filtered.status).toBe(200)
      expect(filtered.data.proof_requests).toHaveLength(1)
      expect(filtered.data.proof_requests[0].id).toBe(
        firstCustom.proof_request_id
      )
      expect(filtered.data.proof_requests[0].order_id).toBe(firstOrder.id)

      const all = await api.get("/admin/proofs", {
        headers: { Authorization: `Bearer ${f.adminToken}` },
      })
      const allIds = all.data.proof_requests.map((r: any) => r.id)
      expect(allIds).toEqual(
        expect.arrayContaining([
          firstCustom.proof_request_id,
          secondCustom.proof_request_id,
        ])
      )
    })

    it("allows admin proof uploads without customer MIME or size limits", async () => {
      const cart = await createCart()
      await addShipping(cart.id)
      const custom = await addCustomItem(cart.id)
      const placed = await completeCustomCart(cart.id)
      expect(placed.status).toBe(200)

      const form = new FormData()
      form.append(
        "file",
        new Blob(["unknown bytes"], { type: "application/x-unknown-format" }),
        "artwork.psd"
      )
      const upload = await api.post("/admin/proofs/upload", form, {
        headers: { Authorization: `Bearer ${f.adminToken}` },
      })
      expect(upload.status).toBe(201)
      expect(upload.data.upload.key).toContain("proof/")

      const version = await api.post(
        `/admin/proofs/${custom.proof_request_id}/versions`,
        { file_key: upload.data.upload.key },
        { headers: { Authorization: `Bearer ${f.adminToken}` } }
      )
      expect(version.status).toBe(201)
      expect(version.data.proof.version).toBe(1)

      const oversized = await uploadFileWorkflow(f.container).run({
        input: {
          scope: "proof",
          owner_id: f.adminId,
          filename: "large.psd",
          mime_type: "application/x-unknown-format",
          size: 100 * 1024 * 1024,
          content: Buffer.from("x").toString("base64"),
        },
      })
      expect(oversized.result.key).toContain("proof/")
    })

    it("creates one payment collection for the full order total in awaiting_payment", async () => {
      const { order } = await createAwaitingPaymentOrder()

      const first = await api.post(
        `/store/custom-orders/${order.id}/payment-collection`,
        {},
        authHeaders(f.customerToken)
      )
      expect(first.status).toBe(200)
      const collection = first.data.payment_collection
      expect(collection.currency_code).toBe(order.currency_code)
      expect(Number(collection.amount)).toBe(Number(order.total))
      expect(collection.status).toBe("not_paid")

      // A second call reuses the same collection and keeps the full total.
      const second = await api.post(
        `/store/custom-orders/${order.id}/payment-collection`,
        {},
        authHeaders(f.customerToken)
      )
      expect(second.status).toBe(200)
      expect(second.data.payment_collection.id).toBe(collection.id)
      expect(Number(second.data.payment_collection.amount)).toBe(
        Number(order.total)
      )
    })

    it("pays an awaiting_payment order with the region provider and marks it paid on capture", async () => {
      const { order, custom } = await createAwaitingPaymentOrder()

      const sessionRes = await api.post(
        `/store/custom-orders/${order.id}/payment-sessions`,
        { provider_id: "pp_system_default", data: { note: "keep-me" } },
        authHeaders(f.customerToken)
      )
      expect(sessionRes.status).toBe(200)
      const paymentCollection = sessionRes.data.payment_collection
      const paymentSession = sessionRes.data.payment_session
      expect(paymentCollection.currency_code).toBe(order.currency_code)
      expect(Number(paymentCollection.amount)).toBe(Number(order.total))
      expect(paymentSession.provider_id).toBe("pp_system_default")
      expect(paymentSession.status).toBe("pending")
      expect(Number(paymentSession.amount)).toBe(Number(order.total))
      expect(paymentSession.data).toMatchObject({ note: "keep-me" })

      // Client data (for example Adyen details) is accepted for the order's
      // own session and the session stays payable.
      const updateRes = await api.post(
        `/store/custom-orders/${order.id}/payment-sessions/${paymentSession.id}`,
        { client_data: { payment_method: "pm_test" } },
        authHeaders(f.customerToken)
      )
      expect(updateRes.status).toBe(200)
      expect(updateRes.data.payment_session.id).toBe(paymentSession.id)

      const paidEvent = waitForStatusChangedTo("paid")
      const payRes = await api.post(
        `/store/custom-orders/${order.id}/pay`,
        { payment_session_id: paymentSession.id },
        authHeaders(f.customerToken)
      )

      expect(payRes.status).toBe(200)
      expect(payRes.data.status).toBe("captured")
      expect(payRes.data.payment).toMatchObject({
        amount: expect.anything(),
        currency_code: order.currency_code,
        provider_id: "pp_system_default",
      })
      expect(payRes.data.payment.captured_at).toBeTruthy()
      expect(payRes.data.order.metadata[CUSTOM_ORDER_STATE_METADATA_KEY]).toBe(
        "paid"
      )
      expect(payRes.data.order.payment_status).toBe("captured")

      const event = await paidEvent
      expect(event.data).toEqual({
        order_id: order.id,
        customer_id: f.customerId,
        custom_order_state: "paid",
        previous_state: "awaiting_payment",
        proof_id: null,
        proof_request_id: null,
      })

      const storeOrder = await api.get(
        `/store/orders/${order.id}`,
        storeHeaders(f.customerToken)
      )
      expect(
        storeOrder.data.order.metadata[CUSTOM_ORDER_STATE_METADATA_KEY]
      ).toBe("paid")

      const adminOrder = await api.get(`/admin/orders/${order.id}`, {
        headers: { Authorization: `Bearer ${f.adminToken}` },
      })
      expect(
        adminOrder.data.order.metadata[CUSTOM_ORDER_STATE_METADATA_KEY]
      ).toBe("paid")

      // The payment is recorded as an order transaction.
      const query = f.container.resolve(ContainerRegistrationKeys.QUERY)
      const { data: orderRows } = await query.graph({
        entity: "order",
        fields: [
          "id",
          "transactions.id",
          "transactions.amount",
          "transactions.reference",
          "transactions.reference_id",
        ],
        filters: { id: order.id },
      })
      const transactions = orderRows[0]?.transactions ?? []
      expect(transactions).toHaveLength(1)
      expect(transactions[0].reference).toBe("capture")
      expect(Number(transactions[0].amount)).toBe(Number(order.total))

      // Payment audit entry is separate from the order placement audit entry.
      const stickerService: StickerModuleService = f.container.resolve(
        STICKER_MODULE
      )
      const orderAudits = await stickerService.listAuditLogs({
        entity: "order",
        entity_id: order.id,
      })
      const paidAudits = orderAudits.filter((a) => a.action === "paid")
      expect(paidAudits).toHaveLength(1)
      expect(paidAudits[0].data).toMatchObject({
        order_id: order.id,
        payment_id: payRes.data.payment.id,
        from: "awaiting_payment",
        to: "paid",
      })

      const placementAudits = await stickerService.listAuditLogs({
        entity_id: custom.proof_request_id,
      })
      const placedAudit = placementAudits.find(
        (a) => a.action === "order_placed"
      )
      expect(placedAudit).toBeDefined()
      expect(placedAudit?.id).not.toBe(paidAudits[0].id)
      expect(placementAudits.some((a) => a.action === "paid")).toBe(false)
    })

    it("marks an awaiting_payment order paid when a payment is captured outside the pay route", async () => {
      const { order } = await createAwaitingPaymentOrder()
      const sessionRes = await api.post(
        `/store/custom-orders/${order.id}/payment-sessions`,
        { provider_id: "pp_system_default" },
        authHeaders(f.customerToken)
      )
      expect(sessionRes.status).toBe(200)

      const paymentModule = f.container.resolve(Modules.PAYMENT) as any
      const payment = await paymentModule.authorizePaymentSession(
        sessionRes.data.payment_session.id,
        {}
      )
      expect(payment?.id).toBeTruthy()

      const eventBus = f.container.resolve(Modules.EVENT_BUS)
      const captured = TestEventUtils.waitSubscribersExecution(
        PaymentEvents.CAPTURED,
        eventBus
      )
      await capturePaymentWorkflow(f.container).run({
        input: { payment_id: payment.id },
      })
      await captured

      expect(await getOrderState(order.id)).toBe("paid")
      const stickerService: StickerModuleService = f.container.resolve(
        STICKER_MODULE
      )
      const orderAudits = await stickerService.listAuditLogs({
        entity: "order",
        entity_id: order.id,
      })
      expect(orderAudits.filter((a) => a.action === "paid")).toHaveLength(1)
    })

    it("rejects paying an awaiting_proof order before its proof is approved", async () => {
      const cart = await createCart()
      await addShipping(cart.id)
      await addCustomItem(cart.id)
      const placed = await completeCustomCart(cart.id)
      expect(placed.status).toBe(200)
      const awaitingProofOrder = placed.data.order
      expect(
        awaitingProofOrder.metadata[CUSTOM_ORDER_STATE_METADATA_KEY]
      ).toBe("awaiting_proof")

      for (const [path, body] of [
        [`/store/custom-orders/${awaitingProofOrder.id}/payment-collection`, {}],
        [
          `/store/custom-orders/${awaitingProofOrder.id}/payment-sessions`,
          { provider_id: "pp_system_default" },
        ],
        [`/store/custom-orders/${awaitingProofOrder.id}/pay`, {}],
      ] as Array<[string, Record<string, unknown>]>) {
        const res = await api.post(path, body, {
          ...authHeaders(f.customerToken),
          validateStatus: () => true,
        })
        expect(res.status).toBe(400)
        expect(res.data.message).toBe(PROOFS_NOT_APPROVED)
      }
    })

    it("rejects paying a paid order or a ready-made order with ORDER_NOT_AWAITING_PAYMENT", async () => {
      const readyCart = await createCart([
        { variant_id: f.readyVariantId, quantity: 1 },
      ])
      await addShipping(readyCart.id)

      const { data: readyCollection } = await api.post(
        "/store/payment-collections",
        { cart_id: readyCart.id },
        storeHeaders(f.customerToken)
      )
      await api.post(
        `/store/payment-collections/${readyCollection.payment_collection.id}/payment-sessions`,
        { provider_id: "pp_system_default" },
        storeHeaders(f.customerToken)
      )
      const readyOrderRes = await api.post(
        `/store/carts/${readyCart.id}/complete`,
        {},
        storeHeaders(f.customerToken)
      )
      expect(readyOrderRes.status).toBe(200)
      const readyOrder = readyOrderRes.data.order

      for (const [path, body] of [
        [`/store/custom-orders/${readyOrder.id}/payment-collection`, {}],
        [
          `/store/custom-orders/${readyOrder.id}/payment-sessions`,
          { provider_id: "pp_system_default" },
        ],
        [`/store/custom-orders/${readyOrder.id}/pay`, {}],
      ] as Array<[string, Record<string, unknown>]>) {
        const res = await api.post(path, body, {
          ...authHeaders(f.customerToken),
          validateStatus: () => true,
        })
        expect(res.status).toBe(400)
        expect(res.data.message).toBe(ORDER_NOT_AWAITING_PAYMENT)
      }

      const { order: payableOrder } = await createAwaitingPaymentOrder()
      const sessionRes = await api.post(
        `/store/custom-orders/${payableOrder.id}/payment-sessions`,
        { provider_id: "pp_system_default" },
        authHeaders(f.customerToken)
      )
      const paid = await api.post(
        `/store/custom-orders/${payableOrder.id}/pay`,
        { payment_session_id: sessionRes.data.payment_session.id },
        authHeaders(f.customerToken)
      )
      expect(paid.status).toBe(200)
      expect(paid.data.order.metadata[CUSTOM_ORDER_STATE_METADATA_KEY]).toBe(
        "paid"
      )

      for (const [path, body] of [
        [`/store/custom-orders/${payableOrder.id}/payment-collection`, {}],
        [
          `/store/custom-orders/${payableOrder.id}/payment-sessions`,
          { provider_id: "pp_system_default" },
        ],
        [`/store/custom-orders/${payableOrder.id}/pay`, {}],
      ] as Array<[string, Record<string, unknown>]>) {
        const res = await api.post(path, body, {
          ...authHeaders(f.customerToken),
          validateStatus: () => true,
        })
        expect(res.status).toBe(400)
        expect(res.data.message).toBe(ORDER_NOT_AWAITING_PAYMENT)
      }
    })

    it("rejects paying when not all custom items' proofs are approved", async () => {
      const cart = await createCart()
      await addShipping(cart.id)
      await addCustomItem(cart.id)
      const placed = await completeCustomCart(cart.id)
      expect(placed.status).toBe(200)
      const order = placed.data.order
      expect(order.metadata[CUSTOM_ORDER_STATE_METADATA_KEY]).toBe(
        "awaiting_proof"
      )

      const orderService = f.container.resolve(Modules.ORDER) as any
      await orderService.updateOrders(order.id, {
        metadata: {
          ...(order.metadata ?? {}),
          [CUSTOM_ORDER_STATE_METADATA_KEY]: "awaiting_payment",
        },
      })

      for (const [path, body] of [
        [`/store/custom-orders/${order.id}/payment-collection`, {}],
        [
          `/store/custom-orders/${order.id}/payment-sessions`,
          { provider_id: "pp_system_default" },
        ],
        [`/store/custom-orders/${order.id}/pay`, {}],
      ] as Array<[string, Record<string, unknown>]>) {
        const res = await api.post(path, body, {
          ...authHeaders(f.customerToken),
          validateStatus: () => true,
        })
        expect(res.status).toBe(400)
        expect(res.data.message).toBe(PROOFS_NOT_APPROVED)
      }

      expect(await getOrderState(order.id)).toBe("awaiting_payment")
      const orderModule = f.container.resolve(Modules.ORDER) as any
      const transactions = await orderModule.listOrderTransactions({
        order_id: order.id,
      })
      expect(transactions).toHaveLength(0)
    })

    it("rejects payment providers that are not enabled in the order's region", async () => {
      const { order } = await createAwaitingPaymentOrder()

      for (const providerId of ["pp_stripe_stripe", "pp_adyen_eu"]) {
        const res = await api.post(
          `/store/custom-orders/${order.id}/payment-sessions`,
          { provider_id: providerId },
          {
            ...authHeaders(f.customerToken),
            validateStatus: () => true,
          }
        )
        expect(res.status).toBe(400)
        expect(res.data.message).toBe(PROVIDER_NOT_ENABLED)
      }
    })

    it("keeps foreign orders and foreign payment sessions out of reach", async () => {
      const { order } = await createAwaitingPaymentOrder()
      const sessionRes = await api.post(
        `/store/custom-orders/${order.id}/payment-sessions`,
        { provider_id: "pp_system_default" },
        authHeaders(f.customerToken)
      )
      expect(sessionRes.status).toBe(200)
      const sessionId = sessionRes.data.payment_session.id

      // Another signed-in customer cannot pay or inspect this order.
      const authService = f.container.resolve(Modules.AUTH)
      const foreignEmail = "foreign@test.com"
      const foreignPassword = "foreignpass"
      const foreignAuth = await authService.register("emailpass", {
        url: "/auth/customer/emailpass/register",
        headers: {},
        query: {},
        body: { email: foreignEmail, password: foreignPassword },
        protocol: "http",
      } as any)
      await createCustomerAccountWorkflow(f.container).run({
        input: {
          authIdentityId: foreignAuth.authIdentity!.id,
          customerData: {
            email: foreignEmail,
            first_name: "Foreign",
            last_name: "Customer",
          },
        },
      })
      const { data: foreignLogin } = await api.post(
        "/auth/customer/emailpass",
        { email: foreignEmail, password: foreignPassword }
      )
      const foreignToken = foreignLogin.token

      for (const [path, body] of [
        [`/store/custom-orders/${order.id}/payment-collection`, {}],
        [
          `/store/custom-orders/${order.id}/payment-sessions`,
          { provider_id: "pp_system_default" },
        ],
        [
          `/store/custom-orders/${order.id}/payment-sessions/${sessionId}`,
          { client_data: { payment_method: "pm_foreign" } },
        ],
        [`/store/custom-orders/${order.id}/pay`, {}],
      ] as Array<[string, Record<string, unknown>]>) {
        const res = await api.post(path, body, {
          ...authHeaders(foreignToken),
          validateStatus: () => true,
        })
        expect(res.status).toBe(404)
        expect(res.data.message).toBe(ORDER_NOT_FOUND)
      }

      // A session from one order cannot be used to pay another order.
      const { order: otherOrder } = await createAwaitingPaymentOrder()
      const crossOrderPay = await api.post(
        `/store/custom-orders/${otherOrder.id}/pay`,
        { payment_session_id: sessionId },
        { ...authHeaders(f.customerToken), validateStatus: () => true }
      )
      expect(crossOrderPay.status).toBe(404)
      expect(crossOrderPay.data.message).toBe(PAYMENT_SESSION_NOT_FOUND)
      expect(await getOrderState(otherOrder.id)).toBe("awaiting_payment")
    })
  },
})
