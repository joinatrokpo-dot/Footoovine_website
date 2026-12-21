import { randomUUID } from 'node:crypto'

import { sql } from '@payloadcms/db-postgres'
import type { Payload } from 'payload'

import { userIsAdmin } from '@/access/isAdmin'
import { escape } from '@/lib/email/resetPassword'
import { sendMail } from '@/lib/email/send'
import { notifyAdmins, notifyUser } from '@/lib/notify'
import { holdPayment } from '@/lib/payment/simulated'
import { formatFcfa, type OrderRecord } from '@/lib/prototype-data'
import { calculateCommissionSplit } from '@/lib/rules/commission'
import { getSettings } from '@/lib/settings'
import { toOrderRecord } from '@/lib/orders/record'
import { withTransaction } from '@/lib/transaction'
import type { Article, User } from '@/payload-types'

export type Delivery = { fullName: string; phone: string; address: string; notes?: string }
export type PlaceOrderResult = { ok: true; orders: OrderRecord[] } | { ok: false; error: string }

class Unavailable extends Error {}

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

// Input comes straight from the browser: validate everything before touching the database.
function parseInput(
  input: unknown,
): { articleIds: number[]; delivery: Delivery } | { error: string } {
  const { articleIds, delivery } = (input ?? {}) as {
    articleIds?: unknown
    delivery?: Record<string, unknown>
  }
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
  if (!/^\+?[\d\s.-]{8,20}$/.test(d.phone))
    return { error: 'Indiquez un numéro de téléphone valide.' }
  if (d.address.length < 5) return { error: 'Indiquez votre adresse de livraison.' }
  // Sorted so two carts sharing articles always lock rows in the same order (no deadlock).
  return { articleIds: ids.sort((a, b) => a - b), delivery: d }
}

// Checkout: all-or-nothing, one order per seller (each with its own return delay and payout).
export async function placeOrderAs(
  payload: Payload,
  user: User | null,
  input: unknown,
): Promise<PlaceOrderResult> {
  if (!user) return { ok: false, error: 'Connectez-vous pour commander.' }
  if (userIsAdmin(user)) return { ok: false, error: 'Les comptes de l’équipe ne passent pas de commande.' }
  const parsed = parseInput(input)
  if ('error' in parsed) return { ok: false, error: parsed.error }

  const { commissionRate } = await getSettings(payload)
  try {
    const result = await withTransaction(payload, async (req, db) => {
      const { docs: articles } = await payload.find({
        collection: 'articles',
        where: { id: { in: parsed.articleIds } },
        depth: 1,
        limit: 0,
        sort: 'id',
        req,
      })
      if (articles.length !== parsed.articleIds.length)
        throw new Unavailable('Article plus disponible')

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
        const { commissionFcfa, sellerShareFcfa } = calculateCommissionSplit(
          priceFcfa,
          commissionRate,
        )
        const created = await payload.create({
          collection: 'orders',
          data: {
            checkoutId,
            buyer: user.id,
            seller: seller.id,
            articles: items.map((a) => a.id),
            priceFcfa,
            // Delivery is negotiated off the site: the site never charges it.
            deliveryFeeFcfa: 0,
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
        const { reference } = await holdPayment(created.id, priceFcfa)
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
        await notifyAdmins(req, 'commandes', {
          kind: 'commande',
          message: `Nouvelle commande ${order.number}.`,
          link: '/admin?section=commandes',
        })
        records.push(toOrderRecord({ ...order, articles: items, seller }))
      }

      return { ok: true as const, orders: records }
    })
    // After the commit: no e-mail for an order that was rolled back. Awaited so Vercel lets it finish.
    const total = result.orders.reduce((sum, o) => sum + o.priceFcfa, 0)
    await sendMail(payload, {
      to: user.email,
      firstName: user.firstName,
      subject: 'Ta commande Footoovine est confirmée',
      paragraphs: [
        'Merci pour ta commande ! Ton panier est validé :',
        `<ul>${result.orders.map((o) => `<li>${escape(o.articleTitle)} — ${formatFcfa(o.priceFcfa)}</li>`).join('')}</ul>`,
        `Total : <strong>${formatFcfa(total)}</strong>. Ton paiement est gardé par Footoovine jusqu’à ce que tu confirmes la réception.`,
        'L’équipe te contacte pour organiser la livraison.',
      ],
      button: { label: 'Suivre ma commande', path: '/compte/acheteur' },
    })
    return result
  } catch (error) {
    if (error instanceof Unavailable) return { ok: false, error: error.message }
    throw error
  }
}
