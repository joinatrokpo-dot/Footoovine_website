import type { Payload } from 'payload'

import { photoUrl } from '@/lib/data/catalog'
import { toOrderRecord } from '@/lib/orders/record'
import { getSession } from '@/lib/payload'
import type { OrderRecord, SellerSubmission } from '@/lib/prototype-data'
import { returnTimeline } from '@/lib/rules/returnTimeline'
import type { Article, Category, Order, User } from '@/payload-types'

const HOUR = 3_600_000
const idOf = (v: unknown) => (v && typeof v === 'object' && 'id' in v ? v.id : v)

export function toSubmission(a: Article, deliverySent = false): SellerSubmission {
  return {
    id: String(a.id),
    title: a.title,
    category: typeof a.category === 'object' ? (a.category as Category).name : '',
    priceFcfa: a.priceFcfa,
    condition: a.condition,
    size: a.size ?? undefined,
    description: a.description ?? '',
    image: photoUrl(a.photos),
    status: a.status,
    adminFeedback: a.adminFeedback ?? undefined,
    sold: Boolean(a.sold),
    deliveryMarkedSent: deliverySent,
  }
}

const mySales = (payload: Payload, user: User) =>
  payload
    .find({ collection: 'orders', where: { seller: { equals: user.id } }, depth: 1, limit: 0 })
    .then((r) => r.docs)

// The buyer said yes or the 48 h are over: only the seller's missing Mobile Money number holds the money back.
const waitsForNumber = (o: Order, user: User, now = new Date()) =>
  !user.payoutMobileMoney &&
  o.paymentStatus === 'retenu' &&
  o.payoutStatus === 'En attente du retour' &&
  (o.buyerReturnChoice === 'ok' ||
    Boolean(
      o.deliverySentAt &&
        returnTimeline(o.firstNoticeAt ? new Date(o.firstNoticeAt) : null, new Date(o.deliverySentAt), now).deadlinePassed,
    ))

export async function getMySubmissionsAs(
  payload: Payload,
  user: User | null,
): Promise<SellerSubmission[]> {
  if (!user) return []
  const [{ docs }, sales] = await Promise.all([
    payload.find({
      collection: 'articles',
      where: { seller: { equals: user.id } },
      sort: '-updatedAt',
      depth: 1,
      limit: 0,
    }),
    mySales(payload, user),
  ])
  const sent = new Set(sales.filter((o) => o.deliverySentAt).flatMap((o) => o.articles.map(idOf)))
  return docs.map((a) => toSubmission(a, sent.has(a.id)))
}

export async function getMySalesAs(payload: Payload, user: User | null): Promise<OrderRecord[]> {
  if (!user) return []
  const now = new Date()
  return (await mySales(payload, user)).map((o) => {
    const createdAt = o.createdAt ? new Date(o.createdAt).getTime() : now.getTime()
    return {
      ...toOrderRecord(o, null, now),
      paidHoursAgo: Math.max(0, Math.floor((now.getTime() - createdAt) / HOUR)),
      missingNumber: waitsForNumber(o, user, now),
    }
  })
}

export async function getMyEarningsAs(payload: Payload, user: User | null) {
  if (!user) return { pendingFcfa: 0, missingNumberFcfa: 0, paidFcfa: 0, payouts: [] }
  const [sales, { docs: payouts }] = await Promise.all([
    mySales(payload, user),
    payload.find({
      collection: 'payouts',
      where: { seller: { equals: user.id } },
      sort: '-createdAt',
      limit: 0,
      depth: 0,
    }),
  ])
  const held = sales.filter((o) => o.paymentStatus === 'retenu')
  const share = (list: Order[]) => list.reduce((s, o) => s + o.sellerShareFcfa, 0)
  return {
    pendingFcfa: share(held.filter((o) => !waitsForNumber(o, user))),
    missingNumberFcfa: share(held.filter((o) => waitsForNumber(o, user))),
    paidFcfa: payouts.reduce((s, p) => s + p.amountFcfa, 0),
    payouts: payouts.map((p) => ({ amountFcfa: p.amountFcfa, date: p.createdAt })),
  }
}

export const getMySubmissions = async () => {
  const s = await getSession()
  return getMySubmissionsAs(s.payload, s.user)
}
export const getMySales = async () => {
  const s = await getSession()
  return getMySalesAs(s.payload, s.user)
}
export const getMyEarnings = async () => {
  const s = await getSession()
  return getMyEarningsAs(s.payload, s.user)
}
