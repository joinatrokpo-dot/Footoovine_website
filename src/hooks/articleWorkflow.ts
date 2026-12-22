import { APIError, type CollectionAfterChangeHook, type CollectionBeforeChangeHook, type PayloadRequest } from 'payload'

import { userHasPermission } from '@/access/isAdmin'
import { notifyAdmins, notifyUser } from '@/lib/notify'
import type { Article } from '@/payload-types'

type Status = Article['status']

// Fields only the team (or trusted server code, which runs without a user) may change.
const STAFF_FIELDS = ['status', 'reviewStage', 'sold', 'seller', 'publishedAt', 'adminFeedback'] as const

// Double review (CDC): initial check, then the seller sends the final listing, then the final check.
const TRANSITIONS: Record<string, Status[]> = {
  'En attente de validation/initiale': ['Accepté', 'Refusé'],
  'En attente de validation/finale': ['Publié', 'Refusé'],
}

const idOf = (v: unknown) => (v && typeof v === 'object' && 'id' in v ? v.id : v)
const same = (a: unknown, b: unknown) => (idOf(a) ?? null) === (idOf(b) ?? null)

// A member may only attach their own article photos (never someone else's, nor claim evidence).
async function assertOwnPhotos(req: PayloadRequest, photos: unknown) {
  const ids = Array.isArray(photos) ? [...new Set(photos.map(idOf))] : []
  if (!req.user || ids.length === 0) return
  const { totalDocs } = await req.payload.count({
    collection: 'media',
    where: { and: [{ id: { in: ids } }, { owner: { equals: req.user.id } }, { usage: { equals: 'article' } }] },
    req,
  })
  if (totalDocs !== ids.length) throw new APIError('Photo non autorisée', 403)
}

export const enforceArticleWorkflow: CollectionBeforeChangeHook<Article> = async ({ context, data, originalDoc, operation, req }) => {
  const isStaff = !req.user || userHasPermission(req.user, 'articles')
  // A team member who also sells is checked like any seller on her own articles.
  const bySeller = Boolean(req.user) && (operation === 'create' || same(originalDoc?.seller, req.user?.id))
  if ((!isStaff || bySeller) && 'photos' in data) await assertOwnPhotos(req, data.photos)
  if ((!isStaff || bySeller) && data.listingPhoto) await assertOwnPhotos(req, [data.listingPhoto])

  if (operation === 'create') {
    if (req.user) {
      Object.assign(data, {
        seller: req.user.id,
        status: 'En attente de validation',
        reviewStage: 'initiale',
        sold: false,
        publishedAt: null,
        adminFeedback: null,
      })
    }
    return data
  }
  if (!originalDoc) return data

  // On her own articles (or one she would take over), a team member who sells is a seller like any other.
  if (!isStaff || bySeller || (Boolean(req.user) && same(data.seller, req.user?.id))) {
    const changed = STAFF_FIELDS.filter((f) => f in data && !same(data[f], originalDoc[f]))
    if (changed.length) throw new APIError(`Modification non autorisée : ${changed.join(', ')}`, 403)
  }
  // An accepted article edited by its seller is the final listing, sent for the second review. For a seller who
  // is also a team member, only the final-listing form counts (not her other edits as staff).
  const finalListing = !isStaff || context?.finalListing === true
  const keepsStatus = !data.status || data.status === originalDoc.status
  if (bySeller && finalListing && keepsStatus && originalDoc.status === 'Accepté') {
    Object.assign(data, { status: 'En attente de validation', reviewStage: 'finale' })
    return data
  }
  if (!isStaff) return data

  if (data.status && data.status !== originalDoc.status) {
    const allowed = TRANSITIONS[`${originalDoc.status}/${originalDoc.reviewStage}`] ?? []
    if (!allowed.includes(data.status)) throw new APIError('Transition non autorisée', 400)
    if (data.status === 'Publié') {
      // A seller's articles go public only once an admin has checked her identity document.
      const seller = await req.payload.findByID({
        collection: 'users',
        id: idOf(originalDoc.seller) as number,
        depth: 0,
        overrideAccess: true,
        req,
      })
      if (seller.identityStatus !== 'vérifiée')
        throw new APIError('L’identité du/de la vendeur(se) n’est pas encore vérifiée.', 400)
      data.publishedAt = new Date().toISOString()
    }
  }
  return data
}

const SELLER_MESSAGES: Partial<Record<Status, string>> = {
  Accepté: 'est accepté : envoyez maintenant l’annonce finale.',
  Refusé: 'a été refusé.',
  Publié: 'est publié dans le catalogue.',
  'En attente de validation': 'est envoyé pour la validation finale.',
}

export const notifyArticleChange: CollectionAfterChangeHook<Article> = async ({ doc, previousDoc, operation, req }) => {
  const statusChanged = operation === 'create' || doc.status !== previousDoc?.status
  const link = `/compte/vendeur/articles/${doc.id}`
  if (statusChanged && doc.status === 'En attente de validation') {
    await notifyAdmins(req, 'articles', { kind: 'article', message: `Article à valider : « ${doc.title} »`, link })
  }
  if (operation !== 'update') return doc
  const seller = idOf(doc.seller) as number
  if (statusChanged) {
    const text = SELLER_MESSAGES[doc.status]
    if (text) await notifyUser(req, seller, { kind: 'article', message: `Votre article « ${doc.title} » ${text}`, link })
  } else if (doc.adminFeedback && doc.adminFeedback !== previousDoc.adminFeedback) {
    await notifyUser(req, seller, {
      kind: 'article',
      message: `Complément demandé pour « ${doc.title} » : ${doc.adminFeedback}`,
      link,
    })
  }
  return doc
}
