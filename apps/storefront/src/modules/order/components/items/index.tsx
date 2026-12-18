import { Fragment } from "react"
import repeat from "@lib/util/repeat"
import { HttpTypes } from "@medusajs/types"
import { Table } from "@modules/common/components/ui"

import { ProofRequest } from "@lib/data/proofs"
import { AppLocale, Dictionary, formatNumber } from "@lib/i18n"
import {
  customOptionLabel,
  findProofRequestForItem,
  readCustomItemMetadata,
} from "@lib/util/custom-item"
import ProofCard from "@modules/account/components/proof-review/proof-card"
import Divider from "@modules/common/components/divider"
import Item from "@modules/order/components/item"
import SkeletonLineItem from "@modules/skeletons/components/skeleton-line-item"

type ItemsProps = {
  order: HttpTypes.StoreOrder
  dict?: Dictionary
  locale?: AppLocale
  proofs?: ProofRequest[]
  readOnly?: boolean
}

const Items = ({ order, dict, locale, proofs, readOnly = false }: ItemsProps) => {
  const items = order.items

  return (
    <div className="flex flex-col">
      <Divider className="!mb-0" />
      <Table>
        <Table.Body data-testid="products-table">
          {items?.length
            ? items
                .sort((a, b) => {
                  return (a.created_at ?? "") > (b.created_at ?? "") ? -1 : 1
                })
                .map((item) => {
                  const metadata = readCustomItemMetadata(item.metadata)
                  const proofRequest =
                    metadata && proofs ? findProofRequestForItem(proofs, item) : undefined

                  return (
                    <Fragment key={item.id}>
                      <Item
                        item={item}
                        currencyCode={order.currency_code}
                      />
                      {metadata && dict && locale && (
                        <Table.Row data-testid="custom-item-details">
                          <Table.Cell
                            className="!pl-0 !pr-0 p-4 pt-0"
                            colSpan={3}
                          >
                            <div className="flex flex-col gap-1 text-small-regular text-ui-fg-subtle leading-relaxed [overflow-wrap:anywhere]">
                              <p data-testid="custom-item-meta">
                                {metadata.widthIn !== undefined &&
                                metadata.heightIn !== undefined ? (
                                  <span data-testid="custom-item-size">
                                    {formatNumber(locale, metadata.widthIn)}″ ×{" "}
                                    {formatNumber(locale, metadata.heightIn)}″
                                    {metadata.areaSqIn !== undefined && (
                                      <>
                                        {" · "}
                                        {formatNumber(locale, metadata.areaSqIn)}{" "}
                                        {dict["custom.sqin"]}
                                      </>
                                    )}
                                  </span>
                                ) : null}
                                {metadata.options.length > 0 && (
                                  <>
                                    {metadata.widthIn !== undefined &&
                                    metadata.heightIn !== undefined
                                      ? " · "
                                      : ""}
                                    <span data-testid="custom-item-options">
                                      {metadata.options
                                        .map((o) => customOptionLabel(o, locale))
                                        .filter(Boolean)
                                        .join(" · ")}
                                    </span>
                                  </>
                                )}
                              </p>
                              {metadata.artworkFilename && (
                                <p data-testid="custom-item-artwork">
                                  {dict["order.artworkFile"]}:{" "}
                                  {metadata.artworkFilename}
                                </p>
                              )}
                              {proofRequest && (
                                <ProofCard
                                  dict={dict}
                                  locale={locale}
                                  currencyCode={order.currency_code}
                                  request={proofRequest}
                                  readOnly={readOnly}
                                  compact
                                />
                              )}
                            </div>
                          </Table.Cell>
                        </Table.Row>
                      )}
                    </Fragment>
                  )
                })
            : repeat(5).map((i) => {
                return <SkeletonLineItem key={i} />
              })}
        </Table.Body>
      </Table>
    </div>
  )
}

export default Items
