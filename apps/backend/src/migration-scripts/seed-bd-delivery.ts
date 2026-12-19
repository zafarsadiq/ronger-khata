import { MedusaContainer } from "@medusajs/framework"
import type { LinkDefinition } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import {
  createShippingOptionsWorkflow,
  createStockLocationsWorkflow,
  linkSalesChannelsToStockLocationWorkflow,
} from "@medusajs/medusa/core-flows"
import { BD_DISTRICTS } from "../lib/bd-districts"
import { DISTRICT_MODULE } from "../modules/district"
import DistrictModuleService from "../modules/district/service"

const LOCATION_NAME = "Dhaka Warehouse"
const FULFILLMENT_SET_NAME = "Bangladesh delivery"
const SHIPPING_OPTION_NAME = "Delivery Charge"
const PROVIDER_ID = "district_delivery"

async function safeLink(
  link: {
    create: (input: LinkDefinition | LinkDefinition[]) => Promise<unknown>
  },
  input: LinkDefinition,
  logger: { warn: (message: string) => void }
) {
  try {
    await link.create(input)
  } catch (error) {
    logger.warn(
      `Link already exists or could not be created: ${
        (error as Error).message
      }`
    )
  }
}

export default async function seedBdDelivery({
  container,
}: {
  container: MedusaContainer
}) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const link = container.resolve(ContainerRegistrationKeys.LINK)
  const fulfillment = container.resolve(Modules.FULFILLMENT)
  const districtService: DistrictModuleService = container.resolve(
    DISTRICT_MODULE
  )

  // ---- 64 Bangladesh districts -------------------------------------------------
  const existingDistricts = await districtService.listDistrictDeliveryCharges()
  if (!existingDistricts.length) {
    await districtService.createDistrictDeliveryCharges(
      BD_DISTRICTS.map((name) => ({ name, charge: null }))
    )
    logger.info(`Seeded ${BD_DISTRICTS.length} Bangladesh districts.`)
  }

  // ---- Prerequisites -----------------------------------------------------------
  const { data: stores } = await query.graph({
    entity: "store",
    fields: ["id", "default_sales_channel_id"],
  })
  const defaultSalesChannelId = stores[0]?.default_sales_channel_id

  const { data: profiles } = await query.graph({
    entity: "shipping_profile",
    fields: ["id"],
  })
  const shippingProfile = profiles[0]

  if (!shippingProfile) {
    logger.warn("No shipping profile found; skipping Bangladesh delivery setup.")
    return
  }

  // ---- Stock location ----------------------------------------------------------
  const { data: locations } = await query.graph({
    entity: "stock_location",
    fields: ["id", "name"],
  })
  let stockLocation = (locations as { id: string; name: string }[]).find(
    (location) => location.name === LOCATION_NAME
  )

  if (!stockLocation) {
    const {
      result: [created],
    } = await createStockLocationsWorkflow(container).run({
      input: {
        locations: [
          {
            name: LOCATION_NAME,
            address: {
              city: "Dhaka",
              country_code: "BD",
              address_1: "",
            },
          },
        ],
      },
    })
    stockLocation = created
    logger.info(`Created stock location "${LOCATION_NAME}".`)
  }

  await safeLink(
    link,
    {
      [Modules.STOCK_LOCATION]: { stock_location_id: stockLocation.id },
      [Modules.FULFILLMENT]: { fulfillment_provider_id: "manual_manual" },
    },
    logger
  )
  await safeLink(
    link,
    {
      [Modules.STOCK_LOCATION]: { stock_location_id: stockLocation.id },
      [Modules.FULFILLMENT]: { fulfillment_provider_id: PROVIDER_ID },
    },
    logger
  )

  if (defaultSalesChannelId) {
    try {
      await linkSalesChannelsToStockLocationWorkflow(container).run({
        input: { id: stockLocation.id, add: [defaultSalesChannelId] },
      })
    } catch (error) {
      logger.warn(
        `Could not link stock location to the default sales channel: ${
          (error as Error).message
        }`
      )
    }
  } else {
    logger.warn(
      "No default sales channel found; link the Dhaka Warehouse stock location to a sales channel in Admin."
    )
  }

  // ---- Fulfillment set + service zone -----------------------------------------
  const { data: fulfillmentSets } = await query.graph({
    entity: "fulfillment_set",
    fields: ["id", "name"],
  })
  let fulfillmentSet = (
    fulfillmentSets as { id: string; name: string }[]
  ).find((set) => set.name === FULFILLMENT_SET_NAME)

  let serviceZoneId: string | undefined

  if (!fulfillmentSet) {
    const created = await fulfillment.createFulfillmentSets({
      name: FULFILLMENT_SET_NAME,
      type: "shipping",
      service_zones: [
        {
          name: "Bangladesh",
          geo_zones: [{ country_code: "bd", type: "country" }],
        },
      ],
    })
    fulfillmentSet = { id: created.id, name: created.name }
    serviceZoneId = created.service_zones?.[0]?.id
    logger.info(`Created fulfillment set "${FULFILLMENT_SET_NAME}".`)
  } else {
    const { data: sets } = await query.graph({
      entity: "fulfillment_set",
      fields: ["id", "service_zones.id"],
      filters: { id: fulfillmentSet.id },
    })
    serviceZoneId = (sets[0] as { service_zones?: { id: string }[] })
      ?.service_zones?.[0]?.id
  }

  if (!serviceZoneId) {
    logger.warn(
      `Fulfillment set "${FULFILLMENT_SET_NAME}" has no service zone; skipping shipping option.`
    )
    return
  }

  await safeLink(
    link,
    {
      [Modules.STOCK_LOCATION]: { stock_location_id: stockLocation.id },
      [Modules.FULFILLMENT]: { fulfillment_set_id: fulfillmentSet.id },
    },
    logger
  )

  // ---- Calculated "Delivery Charge" shipping option ----------------------------
  const { data: shippingOptions } = await query.graph({
    entity: "shipping_option",
    fields: ["id", "name"],
  })
  const exists = (shippingOptions as { id: string; name: string }[]).some(
    (option) => option.name === SHIPPING_OPTION_NAME
  )

  if (!exists) {
    await createShippingOptionsWorkflow(container).run({
      input: [
        {
          name: SHIPPING_OPTION_NAME,
          price_type: "calculated",
          provider_id: PROVIDER_ID,
          service_zone_id: serviceZoneId,
          shipping_profile_id: shippingProfile.id,
          type: {
            label: "Delivery",
            description: "Delivery charge by district",
            code: "delivery",
          },
          rules: [
            { attribute: "enabled_in_store", value: "true", operator: "eq" },
            { attribute: "is_return", value: "false", operator: "eq" },
          ],
        },
      ],
    })
    logger.info(`Created shipping option "${SHIPPING_OPTION_NAME}".`)
  }

  logger.info("Finished seeding Bangladesh delivery setup.")
}
