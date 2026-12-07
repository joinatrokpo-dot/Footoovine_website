import type { OrderRecord } from '@/lib/prototype-data'
import type { Article, Claim, Order, User } from '@/payload-types'

const HOUR = 3_600_000

// Front-end shape of an order. Never carries the buyer's phone or address.
export function toOrderRecord(order: Order, claim?: Claim | null, now = new Date()): OrderRecord {
  const articles = order.articles.filter((a): a is Article => typeof a === 'object')
  const seller = typeof order.seller === 'object' ? (order.seller as User) : null
  const sentAt = order.deliverySentAt ? new Date(order.deliverySentAt).getTime() : null
  return {
    id: String(order.id),
    articleTitle: articles.map((a) => a.title).join(', '),
    priceFcfa: order.priceFcfa,
    deliveryFeeFcfa: order.deliveryFeeFcfa,
    buyerName: order.delivery.fullName,
    sellerLabel: seller?.sellerLabel ?? '',
    city: seller?.city ?? '',
    statusLabel: order.status,
    deliverySentHoursAgo: sentAt ? Math.max(0, Math.floor((now.getTime() - sentAt) / HOUR)) : 0,
    buyerReturnChoice: order.buyerReturnChoice ?? undefined,
    claimReason: claim?.motif ?? (claim?.type === 'non_reception' ? 'Colis non reçu' : undefined),
    claimDescription: claim?.description,
    payoutStatus: order.payoutStatus,
  }
}
