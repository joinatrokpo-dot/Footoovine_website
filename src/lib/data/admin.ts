import type { Payload, Where } from 'payload'

import { type AdminPermission, userHasPermission } from '@/access/isAdmin'
import { photoUrl } from '@/lib/data/catalog'
import { toSubmission } from '@/lib/data/seller'
import { toOrderRecord } from '@/lib/orders/record'
import { getPendingIdentitiesAs } from '@/lib/identity'
import { getPayloadClient, requireAdmin } from '@/lib/payload'
import { isTestPayment } from '@/lib/payment/simulated'
import type { OrderRecord, SellerSubmission } from '@/lib/prototype-data'
import { monthlySeries, seriesStart } from '@/lib/rules/monthlySeries'
import { getSettings as readSettings } from '@/lib/settings'
import type { Article, Media, Order, Payout, User } from '@/payload-types'

export { getCategories } from '@/lib/data/catalog'
export { getPendingIdentitiesAs } from '@/lib/identity'

// Every read checks the permission on the server, whatever the interface shows.
function assert(user: User | null, permission: AdminPermission) {
  if (!userHasPermission(user, permission)) throw new Error('Accès réservé à l’équipe.')
}
const label = (u: unknown) =>
  u && typeof u === 'object' ? ((u as User).sellerLabel ?? (u as User).email) : ''

export type PendingSubmission = SellerSubmission & {
  reviewStage: Article['reviewStage']
  sellerLabel: string
}

export async function getPendingSubmissionsAs(
  payload: Payload,
  user: User | null,
): Promise<PendingSubmission[]> {
  assert(user, 'articles')
  const { docs } = await payload.find({
    collection: 'articles',
    where: { status: { equals: 'En attente de validation' } },
    sort: 'updatedAt',
    depth: 1,
    limit: 0,
  })
  return docs.map((a) => ({
    ...toSubmission(a),
    reviewStage: a.reviewStage,
    sellerLabel: label(a.seller),
  }))
}

export type OrderFilter = 'toutes' | 'a_remettre' | 'en_livraison' | 'suspendues'
const ORDER_FILTERS: Record<OrderFilter, Where | undefined> = {
  toutes: undefined,
  a_remettre: { status: { equals: 'Payée' } },
  en_livraison: {
    and: [
      { status: { equals: 'Remise au livreur' } },
      { payoutStatus: { equals: 'En attente du retour' } },
    ],
  },
  suspendues: { payoutStatus: { in: ['Suspendu (réclamation)', 'Suspendu (non-réception)'] } },
}

// The team follows each delivery: the buyer's phone and address are for the `commandes` permission only.
export type AdminOrder = OrderRecord & {
  number: string
  createdAt: string
  deliverySentAt?: string
  buyerPhone: string
  deliveryAddress: string
  deliveryNotes?: string
}

export async function getAdminOrdersAs(
  payload: Payload,
  user: User | null,
  filter: OrderFilter = 'toutes',
): Promise<AdminOrder[]> {
  assert(user, 'commandes')
  const { docs } = await payload.find({
    collection: 'orders',
    where: ORDER_FILTERS[filter] ?? undefined,
    sort: '-createdAt',
    depth: 1,
    limit: 0,
  })
  return docs.map((o) => ({
    ...toOrderRecord(o),
    number: o.number ?? '',
    createdAt: o.createdAt,
    deliverySentAt: o.deliverySentAt ?? undefined,
    buyerPhone: o.delivery.phone,
    deliveryAddress: o.delivery.address,
    deliveryNotes: o.delivery.notes ?? undefined,
  }))
}

export async function getOpenClaimsAs(payload: Payload, user: User | null) {
  assert(user, 'reclamations')
  const { docs } = await payload.find({
    collection: 'claims',
    where: { status: { equals: 'ouverte' } },
    sort: 'createdAt',
    depth: 1,
    limit: 0,
  })
  return docs.map((c) => ({
    id: String(c.id),
    orderId: String(typeof c.order === 'object' ? c.order.id : c.order),
    orderNumber: typeof c.order === 'object' ? ((c.order as Order).number ?? '') : '',
    type: c.type,
    motif: c.motif ?? undefined,
    description: c.description,
    photos: (c.photos ?? [])
      .map((p) => (typeof p === 'object' ? ((p as Media).url ?? '') : ''))
      .filter(Boolean),
    createdAt: c.createdAt,
  }))
}

export async function getSellerReportsAs(payload: Payload, user: User | null) {
  assert(user, 'articles')
  const { docs } = await payload.find({
    collection: 'seller-reports',
    sort: '-createdAt',
    depth: 1,
    limit: 0,
  })
  return docs.map((r) => {
    const article = typeof r.article === 'object' ? (r.article as Article) : null
    return {
      id: String(r.id),
      articleId: String(article?.id ?? r.article),
      articleTitle: article?.title ?? '',
      image: article ? photoUrl(article.photos) : '',
      sellerLabel: label(r.seller),
      reason: r.reason,
      details: r.details ?? undefined,
      status: r.status,
      createdAt: r.createdAt,
    }
  })
}

export async function getAdminFinanceAs(payload: Payload, user: User | null) {
  assert(user, 'reversements')
  const [{ docs: orders }, { docs: payouts }] = await Promise.all([
    payload.find({ collection: 'orders', depth: 0, limit: 0, pagination: false }),
    payload.find({ collection: 'payouts', depth: 0, limit: 0, pagination: false }),
  ])
  const sum = (list: Order[], f: (o: Order) => number) => list.reduce((s, o) => s + f(o), 0)
  const owed = (list: Payout[]) => list.reduce((s, p) => s + p.amountFcfa, 0)
  const kept = orders.filter((o) => o.paymentStatus !== 'remboursé')
  return {
    salesFcfa: sum(kept, (o) => o.priceFcfa),
    commissionsFcfa: sum(kept, (o) => o.commissionFcfa),
    refundsFcfa: sum(
      orders.filter((o) => o.paymentStatus === 'remboursé'),
      (o) => o.priceFcfa,
    ),
    toPayFcfa: sum(
      orders.filter((o) => o.paymentStatus === 'retenu'),
      (o) => o.sellerShareFcfa,
    ) + owed(payouts.filter((p) => !p.paidAt)),
    paidFcfa: owed(payouts.filter((p) => p.paidAt)),
  }
}

export type PayoutDue = {
  id: string
  orderNumber: string
  sellerLabel: string
  mobileMoney: string
  amountFcfa: number
  confirmedAt: string
  // Simulated checkout: no money was collected, nothing to send.
  test: boolean
}

// Sellers whose sale is confirmed and whose money the team still has to send, oldest first.
export async function getPayoutsDueAs(payload: Payload, user: User | null): Promise<PayoutDue[]> {
  assert(user, 'reversements')
  const { docs } = await payload.find({
    collection: 'payouts',
    where: { paidAt: { exists: false } },
    sort: 'createdAt',
    depth: 1,
    limit: 0,
  })
  return docs.map((p) => ({
    id: String(p.id),
    orderNumber: (typeof p.order === 'object' && p.order.number) || '',
    sellerLabel: label(p.seller),
    mobileMoney: (typeof p.seller === 'object' && p.seller.payoutMobileMoney) || '',
    amountFcfa: p.amountFcfa,
    confirmedAt: p.createdAt,
    test: typeof p.order !== 'object' || isTestPayment(p.order.paymentReference),
  }))
}

// The main admin's charts: the last 12 months, month by month (Cotonou time).
export async function getOwnerTrendsAs(payload: Payload, user: User | null, now = new Date()) {
  assert(user, 'comptes')
  const since = { greater_than_equal: seriesStart(now).toISOString() }
  const all = { depth: 0, limit: 0, pagination: false } as const
  const [logins, users, articles, published, orders] = await Promise.all([
    payload.find({ collection: 'logins', ...all, where: { createdAt: since }, select: { createdAt: true } }),
    payload.find({ collection: 'users', ...all, where: { createdAt: since }, select: { createdAt: true } }),
    // shortcut: reads every article's seller and date to find each seller's first one; a SQL GROUP BY past ~50k articles.
    payload.find({ collection: 'articles', ...all, select: { seller: true, createdAt: true }, sort: 'createdAt' }),
    payload.find({ collection: 'articles', ...all, where: { publishedAt: since }, select: { publishedAt: true } }),
    payload.find({
      collection: 'orders',
      ...all,
      where: { and: [{ createdAt: since }, { paymentStatus: { not_equals: 'remboursé' } }] },
      select: { createdAt: true, priceFcfa: true, commissionFcfa: true },
    }),
  ])
  const firstArticle = new Map<unknown, string>()
  for (const a of articles.docs) if (!firstArticle.has(a.seller)) firstArticle.set(a.seller, a.createdAt)
  const series = (items: { at: string; value?: number }[]) => monthlySeries(items, now)
  return {
    logins: series(logins.docs.map((d) => ({ at: d.createdAt }))),
    signups: series(users.docs.map((d) => ({ at: d.createdAt }))),
    newSellers: series([...firstArticle.values()].map((at) => ({ at }))),
    publishedArticles: series(published.docs.map((d) => ({ at: d.publishedAt! }))),
    salesCount: series(orders.docs.map((d) => ({ at: d.createdAt }))),
    salesFcfa: series(orders.docs.map((d) => ({ at: d.createdAt, value: d.priceFcfa }))),
    commissionsFcfa: series(orders.docs.map((d) => ({ at: d.createdAt, value: d.commissionFcfa }))),
  }
}

const as =
  <A extends unknown[], R>(
    permission: AdminPermission,
    fn: (payload: Payload, user: User, ...args: A) => Promise<R>,
  ) =>
  async (...args: A) =>
    fn(await getPayloadClient(), await requireAdmin(permission), ...args)

export const getPendingSubmissions = as('articles', getPendingSubmissionsAs)
export const getAdminOrders = as('commandes', getAdminOrdersAs)
export const getOpenClaims = as('reclamations', getOpenClaimsAs)
export const getSellerReports = as('articles', getSellerReportsAs)
export const getAdminFinance = as('reversements', getAdminFinanceAs)
export const getOwnerTrends = as('comptes', getOwnerTrendsAs)
export const getPendingIdentities = as('articles', getPendingIdentitiesAs)
export const getSettings = async () => readSettings(await getPayloadClient())

export type AdminActionRow = { id: number; by: string; action: string; link: string | null; at: string }

// The team's latest actions, newest first, for the main admin's « Historique » tab.
export async function getAdminActionsAs(payload: Payload, user: User | null): Promise<AdminActionRow[]> {
  assert(user, 'comptes')
  const { docs } = await payload.find({ collection: 'admin-actions', sort: '-createdAt', limit: 200, depth: 0 })
  return docs.map((d) => ({ id: d.id, by: d.actorName, action: d.action, link: d.link ?? null, at: d.createdAt }))
}
