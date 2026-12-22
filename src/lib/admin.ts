import { APIError, type Payload } from 'payload'

import { userHasPermission, userIsAdmin } from '@/access/isAdmin'
import { logAction } from '@/lib/adminLog'
import { escape } from '@/lib/email/resetPassword'
import { sendMailAfterResponse } from '@/lib/email/send'
import { resolveClaimAs } from '@/lib/orders/buyerReturn'
import type { Article, User } from '@/payload-types'

type Result = { ok: true } | { ok: false; error: string }

// Runs a write with the admin's own rights: collection access and hooks decide, never the interface.
async function attempt(user: User | null, fn: (user: User) => Promise<unknown>): Promise<Result> {
  if (!userIsAdmin(user)) return { ok: false, error: 'Action réservée à l’équipe.' }
  try {
    await fn(user!)
    return { ok: true }
  } catch (error) {
    if (error instanceof APIError) return { ok: false, error: error.message }
    throw error
  }
}

const positiveId = (v: unknown) => {
  const n = Number(v)
  return Number.isInteger(n) && n > 0 ? n : null
}

export type ReviewDecision = 'accepter' | 'refuser' | 'complement' | 'publier'
const STATUS = { accepter: 'Accepté', refuser: 'Refusé', publier: 'Publié' } as const

// E-mails to the seller when the team validates the article: first check, then publication.
// Sent here, once the update is saved, so a rolled-back change never mails the seller.
const SELLER_MAILS: Partial<Record<Article['status'], { subject: string; paragraphs: (title: string) => string[]; button: string }>> = {
  Accepté: {
    subject: 'Ton article est accepté',
    paragraphs: (t) => [
      `Bonne nouvelle : l’équipe Footoovine a accepté ton article <strong>« ${t} »</strong>.`,
      'Dernière étape : envoie l’annonce finale (photos réelles) pour qu’il soit publié.',
    ],
    button: 'Envoyer l’annonce finale',
  },
  Publié: {
    subject: 'Ton article est en ligne',
    paragraphs: (t) => [
      `Ton article <strong>« ${t} »</strong> est validé et publié dans le catalogue Footoovine.`,
      'Tu seras prévenu(e) dès qu’un(e) client(e) le commande.',
    ],
    button: 'Voir mon article',
  },
}

export async function reviewSubmissionAs(
  payload: Payload,
  user: User | null,
  id: unknown,
  decision: ReviewDecision,
  feedback?: string,
): Promise<Result> {
  const articleId = positiveId(id)
  if (!articleId) return { ok: false, error: 'Article introuvable.' }
  const note = feedback?.trim().slice(0, 2000) || undefined
  if (decision === 'complement' && !note)
    return { ok: false, error: 'Précisez le complément demandé.' }
  if (decision !== 'complement' && !(decision in STATUS))
    return { ok: false, error: 'Décision inconnue.' }
  let article: Article | undefined
  const result = await attempt(user, async (u) => {
    article = await payload.update({
      collection: 'articles',
      id: articleId,
      // "Complément" keeps the article pending: only the feedback changes, and the seller is notified.
      data:
        decision === 'complement'
          ? { adminFeedback: note }
          : { status: STATUS[decision], adminFeedback: note },
      user: u,
      overrideAccess: false,
      depth: 0,
    })
  })
  const VERB = { accepter: 'Accepté', refuser: 'Refusé', publier: 'Publié', complement: 'Complément demandé pour' }
  if (result.ok && article)
    await logAction(payload, user, `${VERB[decision]} l’article « ${article.title} » (n° ${article.id})`)
  const mail = article && SELLER_MAILS[article.status]
  // The seller is read as the server: a team member without the « comptes » permission cannot read accounts.
  const sellerId = article && (typeof article.seller === 'object' ? article.seller?.id : article.seller)
  const seller = mail && sellerId ? await payload.findByID({ collection: 'users', id: sellerId, depth: 0, disableErrors: true }) : null
  if (result.ok && mail && seller) {
    const title = escape(article!.title)
    await sendMailAfterResponse(payload, {
      to: seller.email,
      firstName: seller.firstName,
      subject: mail.subject,
      paragraphs: mail.paragraphs(title),
      button: { label: mail.button, path: `/compte/vendeur/articles/${article!.id}` },
    })
  }
  return result
}

export async function resolveClaimFor(
  payload: Payload,
  user: User | null,
  id: unknown,
  outcome: 'reversement' | 'remboursement',
  note?: string,
): Promise<Result> {
  const claimId = positiveId(id)
  if (!claimId || (outcome !== 'reversement' && outcome !== 'remboursement'))
    return { ok: false, error: 'Réclamation introuvable.' }
  return resolveClaimAs(
    payload,
    user,
    claimId,
    outcome === 'reversement' ? 'reverser' : 'rembourser',
    note?.trim().slice(0, 2000),
  )
}

export async function upsertCategoryAs(
  payload: Payload,
  user: User | null,
  input: { id?: unknown; name?: unknown; hasSize?: unknown },
): Promise<Result> {
  const name = typeof input.name === 'string' ? input.name.trim().slice(0, 60) : ''
  if (!name) return { ok: false, error: 'Indiquez le nom de la catégorie.' }
  const data = { name, hasSize: input.hasSize === true }
  const id = input.id === undefined ? null : positiveId(input.id)
  if (input.id !== undefined && !id) return { ok: false, error: 'Catégorie introuvable.' }
  const result = await attempt(user, (u) =>
    id
      ? payload.update({ collection: 'categories', id, data, user: u, overrideAccess: false })
      : payload.create({ collection: 'categories', data, user: u, overrideAccess: false }),
  )
  if (result.ok) await logAction(payload, user, `${id ? 'Modifié' : 'Créé'} la catégorie « ${name} »`)
  return result
}

export async function updateSettingsAs(
  payload: Payload,
  user: User | null,
  input: { commissionRate?: unknown },
): Promise<Result> {
  const data: { commissionRate?: number } = {}
  if (input.commissionRate !== undefined) data.commissionRate = Number(input.commissionRate)
  const result = await attempt(user, (u) =>
    payload.updateGlobal({ slug: 'settings', data, user: u, overrideAccess: false }),
  )
  if (result.ok && data.commissionRate !== undefined)
    await logAction(payload, user, `Commission passée à ${data.commissionRate} %`)
  return result
}

export const MAX_PEPITES = 3

// « Pépites du mois »: up to 3 published, unsold articles, chosen by a team member who validates articles.
export async function setPepitesAs(payload: Payload, user: User | null, ids: unknown): Promise<Result> {
  if (!userHasPermission(user, 'articles')) return { ok: false, error: 'Action réservée à l’équipe articles.' }
  const list = Array.isArray(ids) ? [...new Set(ids.map(positiveId))] : [null]
  if (list.some((id) => id === null)) return { ok: false, error: 'Article introuvable.' }
  if (list.length > MAX_PEPITES) return { ok: false, error: `${MAX_PEPITES} pépites au maximum.` }
  const { totalDocs } = list.length
    ? await payload.count({
        collection: 'articles',
        where: { and: [{ id: { in: list } }, { status: { equals: 'Publié' } }, { sold: { equals: false } }] },
      })
    : { totalDocs: 0 }
  if (totalDocs !== list.length) return { ok: false, error: 'Choisis seulement des articles publiés et pas encore vendus.' }
  // The global itself is reserved to « reglages »: the permission was checked above.
  await payload.updateGlobal({ slug: 'settings', data: { pepites: list as number[] } })
  await logAction(payload, user, `Choisi les pépites du mois (${list.length})`)
  return { ok: true }
}

export async function markReportHandledAs(
  payload: Payload,
  user: User | null,
  id: unknown,
): Promise<Result> {
  const reportId = positiveId(id)
  if (!reportId) return { ok: false, error: 'Signalement introuvable.' }
  const result = await attempt(user, (u) =>
    payload.update({
      collection: 'seller-reports',
      id: reportId,
      data: { status: 'traité' },
      user: u,
      overrideAccess: false,
    }),
  )
  if (result.ok) await logAction(payload, user, `Traité le signalement n° ${reportId}`)
  return result
}
