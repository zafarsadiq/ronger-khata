import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import {
  ContainerRegistrationKeys,
  Modules,
  ProductStatus,
} from "@medusajs/framework/utils"
import {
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
            first_name: "Test",
            last_name: "Customer",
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
      expect(event.data.order_id).toBe(order.id)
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
  },
})
