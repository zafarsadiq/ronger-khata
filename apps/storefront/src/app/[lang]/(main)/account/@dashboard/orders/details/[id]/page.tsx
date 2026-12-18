import { retrieveOrder } from "@lib/data/orders"
import { listCartPaymentMethods } from "@lib/data/payment"
import { listProofRequestsForOrder } from "@lib/data/proofs"
import { getDictionary } from "@lib/i18n"
import { readCustomOrderState } from "@lib/util/custom-order"
import OrderDetailsTemplate from "@modules/order/templates/order-details-template"
import { Metadata } from "next"
import { notFound } from "next/navigation"

type Props = {
  params: Promise<{ id: string }>
  searchParams: Promise<{ payment?: string }>
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const params = await props.params
  const order = await retrieveOrder(params.id).catch(() => null)

  if (!order) {
    notFound()
  }

  return {
    title: `Order #${order.display_id}`,
    description: `View your order`,
  }
}

export default async function OrderDetailPage(props: Props) {
  const params = await props.params
  const [{ dict, locale }, order, search] = await Promise.all([
    getDictionary(),
    retrieveOrder(params.id).catch(() => null),
    props.searchParams,
  ])

  if (!order) {
    notFound()
  }

  const customState = readCustomOrderState(order.metadata)
  const paymentStatus = search?.payment

  const [proofs, paymentMethods] = await Promise.all([
    listProofRequestsForOrder(order.id),
    customState === "awaiting_payment" && order.region_id
      ? listCartPaymentMethods(order.region_id)
      : Promise.resolve(null),
  ])

  return (
    <OrderDetailsTemplate
      order={order}
      dict={dict}
      locale={locale}
      proofs={proofs}
      paymentProviders={paymentMethods ?? []}
      paymentFailed={paymentStatus === "failed"}
      paymentPending={paymentStatus === "pending"}
    />
  )
}
