import {
  isPresent,
  MathBN,
  OrderStatus,
  PriceListType,
} from "@medusajs/framework/utils"
import {
  CUSTOM_ORDER_STATE_METADATA_KEY,
  CustomOrderState,
} from "./custom-order"

type CartLike = Record<string, any>

// Cart snapshot needed to build the order, validate shipping/tax and reserve
// inventory the same way the standard complete-cart flow does.
export const CUSTOM_CART_COMPLETE_FIELDS = [
  "metadata",
  "id",
  "currency_code",
  "email",
  "locale",
  "created_at",
  "updated_at",
  "completed_at",
  "total",
  "subtotal",
  "tax_total",
  "discount_total",
  "discount_tax_total",
  "original_total",
  "original_tax_total",
  "item_total",
  "item_subtotal",
  "item_tax_total",
  "sales_channel_id",
  "original_item_total",
  "original_item_subtotal",
  "original_item_tax_total",
  "shipping_total",
  "shipping_subtotal",
  "shipping_tax_total",
  "original_shipping_tax_total",
  "original_shipping_subtotal",
  "original_shipping_total",
  "raw_total",
  "raw_subtotal",
  "raw_tax_total",
  "raw_discount_total",
  "raw_discount_tax_total",
  "raw_original_total",
  "raw_original_tax_total",
  "raw_item_total",
  "raw_item_subtotal",
  "raw_item_tax_total",
  "raw_sales_channel_id",
  "raw_original_item_total",
  "raw_original_item_subtotal",
  "raw_original_item_tax_total",
  "raw_shipping_total",
  "raw_shipping_subtotal",
  "raw_shipping_tax_total",
  "raw_original_shipping_tax_total",
  "raw_original_shipping_subtotal",
  "raw_original_shipping_total",
  "items.*",
  "items.tax_lines.*",
  "items.adjustments.*",
  "customer.*",
  "shipping_methods.*",
  "shipping_methods.tax_lines.*",
  "shipping_methods.adjustments.*",
  "shipping_address.*",
  "billing_address.*",
  "region.*",
  "region.countries.iso_2",
  "credit_lines.*",
  "promotions.id",
  "items.variant.id",
  "items.variant.product.id",
  "items.variant.product.is_giftcard",
  "items.variant.product.shipping_profile.id",
  "items.variant.manage_inventory",
  "items.variant.allow_backorder",
  "items.variant.inventory_items.inventory_item_id",
  "items.variant.inventory_items.required_quantity",
  "items.variant.inventory_items.inventory.requires_shipping",
  "items.variant.inventory_items.inventory.location_levels.stocked_quantity",
  "items.variant.inventory_items.inventory.location_levels.reserved_quantity",
  "items.variant.inventory_items.inventory.location_levels.raw_stocked_quantity",
  "items.variant.inventory_items.inventory.location_levels.raw_reserved_quantity",
  "items.variant.inventory_items.inventory.location_levels.location_id",
  "items.variant.inventory_items.inventory.location_levels.stock_locations.id",
  "items.variant.inventory_items.inventory.location_levels.stock_locations.name",
  "items.variant.inventory_items.inventory.location_levels.stock_locations.sales_channels.id",
  "items.variant.inventory_items.inventory.location_levels.stock_locations.sales_channels.name",
]

// Reduces the cart snapshot into the order payload accepted by
// createOrdersStep. Custom item metadata (artwork, dimensions, options,
// quantity and server-computed price) is carried over untouched.
export function buildCustomOrderInput(
  cart: CartLike,
  customOrderState: CustomOrderState
) {
  const items = (cart.items ?? []).map((item: CartLike) => {
    const variant = item.variant
    let compareAtUnitPrice = item.compare_at_unit_price
    const isSalePrice =
      variant?.calculated_price?.calculated_price?.price_list_type ===
      PriceListType.SALE

    if (
      !isPresent(compareAtUnitPrice) &&
      isSalePrice &&
      !MathBN.eq(
        variant.calculated_price?.original_amount,
        variant.calculated_price?.calculated_amount
      )
    ) {
      compareAtUnitPrice = variant.calculated_price.original_amount
    }

    return {
      quantity: item.quantity,
      title: item.title ?? variant?.product?.title,
      subtitle: item.subtitle ?? variant?.title,
      thumbnail: item.thumbnail ?? variant?.thumbnail ?? variant?.product?.thumbnail,
      product_id: variant?.product?.id ?? item.product_id,
      product_title: item.product_title ?? variant?.product?.title,
      product_description:
        item.product_description ?? variant?.product?.description,
      product_subtitle: item.product_subtitle ?? variant?.product?.subtitle,
      product_type:
        item.product_type ?? variant?.product?.type?.value ?? null,
      product_type_id: item.product_type_id ?? variant?.product?.type?.id ?? null,
      product_collection:
        item.product_collection ?? variant?.product?.collection?.title ?? null,
      product_handle: item.product_handle ?? variant?.product?.handle,
      variant_id: variant?.id ?? item.variant_id,
      variant_sku: item.variant_sku ?? variant?.sku,
      variant_barcode: item.variant_barcode ?? variant?.barcode,
      variant_title: item.variant_title ?? variant?.title,
      variant_option_values: item.variant_option_values,
      is_discountable:
        item.is_discountable ?? variant?.product?.discountable,
      is_giftcard: variant?.product?.is_giftcard ?? false,
      requires_shipping:
        item.requires_shipping ??
        (isPresent(variant?.product?.shipping_profile?.id) ||
          !!variant?.inventory_items?.some(
            (inventoryItem: CartLike) =>
              !!inventoryItem.inventory?.requires_shipping
          )),
      unit_price: item.unit_price,
      compare_at_unit_price: compareAtUnitPrice,
      is_tax_inclusive: !!item.is_tax_inclusive,
      ...(item.is_custom_price ? { is_custom_price: true } : {}),
      cart_id: cart.id,
      metadata: item.metadata ?? {},
      tax_lines: prepareTaxLinesData(item.tax_lines ?? []),
      adjustments: prepareAdjustmentsData(item.adjustments ?? []),
    }
  })

  const shippingMethods = (cart.shipping_methods ?? []).map(
    (sm: CartLike) => ({
      name: sm.name,
      description: sm.description,
      amount: sm.raw_amount ?? sm.amount,
      is_tax_inclusive: sm.is_tax_inclusive,
      shipping_option_id: sm.shipping_option_id,
      data: sm.data,
      metadata: sm.metadata,
      tax_lines: prepareTaxLinesData(sm.tax_lines ?? []),
      adjustments: prepareAdjustmentsData(sm.adjustments ?? []),
    })
  )

  const creditLines = (cart.credit_lines ?? []).map((creditLine: CartLike) => ({
    amount: creditLine.amount,
    raw_amount: creditLine.raw_amount,
    reference: creditLine.reference,
    reference_id: creditLine.reference_id,
    metadata: creditLine.metadata,
  }))

  const itemAdjustments = items.flatMap(
    (item: CartLike) => item.adjustments ?? []
  )
  const shippingAdjustments = shippingMethods.flatMap(
    (sm: CartLike) => sm.adjustments ?? []
  )
  const promoCodes = [...itemAdjustments, ...shippingAdjustments]
    .map((adjustment: CartLike) => adjustment.code)
    .filter(Boolean)

  const shippingAddress = cart.shipping_address
    ? { ...cart.shipping_address }
    : null
  const billingAddress = cart.billing_address
    ? { ...cart.billing_address }
    : null

  if (shippingAddress) {
    delete shippingAddress.id
  }
  if (billingAddress) {
    delete billingAddress.id
  }

  return {
    region_id: cart.region?.id ?? cart.region_id,
    customer_id: cart.customer?.id ?? cart.customer_id,
    sales_channel_id: cart.sales_channel_id,
    status: OrderStatus.PENDING,
    email: cart.email,
    currency_code: cart.currency_code,
    locale: cart.locale,
    shipping_address: shippingAddress,
    billing_address: billingAddress,
    no_notification: false,
    items,
    shipping_methods: shippingMethods,
    metadata: {
      ...(cart.metadata ?? {}),
      [CUSTOM_ORDER_STATE_METADATA_KEY]: customOrderState,
    },
    promo_codes: promoCodes,
    credit_lines: creditLines,
  }
}

function prepareTaxLinesData(taxLines: CartLike[]) {
  return taxLines.map((d) => ({
    description: d.description,
    tax_rate_id: d.tax_rate_id,
    code: d.code,
    rate: d.rate,
    provider_id: d.provider_id,
    metadata: d.metadata ?? null,
    data: d.data ?? null,
  }))
}

function prepareAdjustmentsData(adjustments: CartLike[]) {
  return adjustments.map((d) => ({
    code: d.code,
    amount: d.amount,
    description: d.description,
    promotion_id: d.promotion_id,
    provider_id: d.provider_id,
    is_tax_inclusive: d.is_tax_inclusive,
  }))
}

export type CustomOrderInventoryInput = {
  items: Array<{
    id: string
    inventory_item_id: string
    required_quantity: number
    allow_backorder: boolean
    quantity: any
    location_ids: string[]
  }>
}

export function buildCustomOrderInventoryInput(
  cart: CartLike
): CustomOrderInventoryInput {
  const salesChannelId = cart.sales_channel_id
  const items: CustomOrderInventoryInput["items"] = []

  for (const item of cart.items ?? []) {
    const variant = item.variant

    if (!variant?.manage_inventory) {
      continue
    }

    for (const inventoryItem of variant.inventory_items ?? []) {
      const levels = inventoryItem.inventory?.location_levels ?? []
      const matchingLevel =
        levels.find((level: CartLike) =>
          (level.stock_locations?.sales_channels ?? []).some(
            (channel: CartLike) => channel.id === salesChannelId
          )
        ) ?? levels[0]
      const locationId =
        matchingLevel?.location_id ?? matchingLevel?.stock_locations?.id

      if (!locationId) {
        continue
      }

      items.push({
        id: item.id,
        inventory_item_id: inventoryItem.inventory_item_id,
        required_quantity: inventoryItem.required_quantity,
        allow_backorder: variant.allow_backorder ?? false,
        quantity: item.quantity,
        location_ids: [locationId],
      })
    }
  }

  return { items }
}

export function buildPromotionUsageInput(cart: CartLike) {
  const computedActions: Array<{ amount: unknown; code: unknown }> = []

  for (const adjustment of [
    ...(cart.items ?? []).flatMap(
      (item: CartLike) => item.adjustments ?? []
    ),
    ...(cart.shipping_methods ?? []).flatMap(
      (method: CartLike) => method.adjustments ?? []
    ),
  ]) {
    computedActions.push({
      amount: adjustment.amount,
      code: adjustment.code,
    })
  }

  return {
    computedActions,
    registrationContext: {
      customer_id: cart.customer?.id || null,
      customer_email: cart.email || null,
    },
  }
}
