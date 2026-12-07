import { randomUUID } from 'node:crypto'

import { sql, type PostgresAdapter } from '@payloadcms/db-postgres'
import { createLocalReq, type Payload } from 'payload'

import { notifyAdmins, notifyUser } from '@/lib/notify'
import { holdPayment } from '@/lib/payment/simulated'
import type { OrderRecord } from '@/lib/prototype-data'
import { calculateCommissionSplit } from '@/lib/rules/commission'
import { getSettings } from '@/lib/settings'
import type { Article, Order, User } from '@/payload-types'

export type Delivery = { fullName: string; phone: string; address: string; notes?: string }
export type PlaceOrderResult = { ok: true; orders: OrderRecord[] } | { ok: false; error: string }

class Unavailable extends Error {}

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

// Input comes straight from the browser: validate everything before touching the database.
function parseInput(input: unknown): { articleIds: number[]; delivery: Delivery } | { error: string } {
  const { articleIds, delivery } = (input ?? {}) as { articleIds?: unknown; delivery?: Record<string, unknown> }
  const ids = Array.isArray(articleIds) ? [...new Set(articleIds.map(Number))] : []
  if (ids.length === 0 || ids.length > 50 || !ids.every((id) => Number.isInteger(id) && id > 0)) {
    return { error: 'Votre panier est vide.' }
  }
  const d = {
    fullName: text(delivery?.fullName, 120),
    phone: text(delivery?.phone, 30),
    address: text(delivery?.address, 300),
    notes: text(delivery?.notes, 500) || undefined,
  }
  if (d.fullName.length < 2) return { error: 'Indiquez votre nom complet.' }
  if (!/^\+?[\d\s.-]{8,20}$/.test(d.phone)) return { error: 'Indiquez un numéro de téléphone valide.' }
  if (d.address.length < 5) return { error: 'Indiquez votre adresse de livraison.' }
  // Sorted so two carts sharing articles always lock rows in the same order (no deadlock).
  return { articleIds: ids.sort((a, b) => a - b), delivery: d }
}

const toOrderRecord = (order: Order, articles: Article[], seller: User): OrderRecord => ({
  id: String(order.id),
  articleTitle: articles.map((a) => a.title).join(', '),
  priceFcfa: order.priceFcfa,
  deliveryFeeFcfa: order.deliveryFeeFcfa,
  buyerName: order.delivery.fullName,
  sellerLabel: seller.sellerLabel ?? '',
  city: seller.city ?? '',
  statusLabel: order.status,
  deliverySentHoursAgo: 0,
  payoutStatus: order.payoutStatus,
})

// Checkout: all-or-nothing, one order per seller (each with its own delivery fee, return delay and payout).
export async function placeOrderAs(payload: Payload, user: User | null, input: unknown): Promise<PlaceOrderResult> {
  if (!user) return { ok: false, error: 'Connectez-vous pour commander.' }
  const parsed = parseInput(input)
  if ('error' in parsed) return { ok: false, error: parsed.error }

  const { commissionRate, deliveryFeeFcfa } = await getSettings(payload)
  const transactionID = await payload.db.beginTransaction()
  if (!transactionID) throw new Error('Transactions indisponibles')
  const req = await createLocalReq({}, payload)
  req.transactionID = transactionID
  const db = (payload.db as unknown as PostgresAdapter).sessions[transactionID].db

  try {
    const { docs: articles } = await payload.find({
      collection: 'articles',
      where: { id: { in: parsed.articleIds } },
      depth: 1,
      limit: 0,
      sort: 'id',
      req,
    })
    if (articles.length !== parsed.articleIds.length) throw new Unavailable('Article plus disponible')

    // Conditional update: under concurrent checkouts only one transaction flips `sold`, the other gets 0 rows.
    for (const a of articles) {
      const res = await db.execute(
        sql`UPDATE articles SET sold = true WHERE id = ${a.id} AND status = 'Publié' AND sold = false RETURNING id`,
      )
      if (res.rows.length !== 1) throw new Unavailable(`Article plus disponible : ${a.title}`)
    }

    const bySeller = new Map<number, { seller: User; articles: Article[] }>()
    for (const a of articles) {
      const seller = a.seller as User
      const group = bySeller.get(seller.id) ?? { seller, articles: [] }
      group.articles.push(a)
      bySeller.set(seller.id, group)
    }

    const checkoutId = randomUUID()
    const records: OrderRecord[] = []
    for (const { seller, articles: items } of bySeller.values()) {
      const priceFcfa = items.reduce((sum, a) => sum + a.priceFcfa, 0)
      const { commissionFcfa, sellerShareFcfa } = calculateCommissionSplit(priceFcfa, commissionRate)
      const created = await payload.create({
        collection: 'orders',
        data: {
          checkoutId,
          buyer: user.id,
          seller: seller.id,
          articles: items.map((a) => a.id),
          priceFcfa,
          deliveryFeeFcfa,
          commissionRate,
          commissionFcfa,
          sellerShareFcfa,
          delivery: parsed.delivery,
          status: 'Payée',
          paymentStatus: 'retenu',
          payoutStatus: 'En attente du retour',
        },
        depth: 0,
        req,
      })
      const { reference } = await holdPayment(created.id, priceFcfa + deliveryFeeFcfa)
      const order = await payload.update({
        collection: 'orders',
        id: created.id,
        data: { paymentReference: reference },
        depth: 0,
        req,
      })
      const titles = items.map((a) => `« ${a.title} »`).join(', ')
      await notifyUser(req, user.id, {
        kind: 'commande',
        message: `Commande ${order.number} confirmée : ${titles}.`,
        link: `/compte/acheteur/commandes/${order.id}`,
      })
      await notifyUser(req, seller.id, {
        kind: 'commande',
        message: `Nouvelle commande ${order.number} : ${titles}. Préparez le colis.`,
        link: `/compte/vendeur/commandes/${order.id}`,
      })
      await notifyAdmins(req, 'commandes', { kind: 'commande', message: `Nouvelle commande ${order.number}.` })
      records.push(toOrderRecord(order, items, seller))
    }

    await payload.db.commitTransaction(transactionID)
    return { ok: true, orders: records }
  } catch (error) {
    await payload.db.rollbackTransaction(transactionID)
    if (error instanceof Unavailable) return { ok: false, error: error.message }
    throw error
  }
}
