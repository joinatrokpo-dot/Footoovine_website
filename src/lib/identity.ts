import type { Payload } from 'payload'

import { userHasPermission } from '@/access/isAdmin'
import { actorName, logAction } from '@/lib/adminLog'
import { notifyAdmins, notifyUser } from '@/lib/notify'
import { withTransaction } from '@/lib/transaction'
import type { User } from '@/payload-types'

type Result = { ok: true } | { ok: false; error: string }

const MAX_BYTES = 10 * 1024 * 1024
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']
const idOf = (v: unknown) => (v && typeof v === 'object' && 'id' in v ? (v.id as number) : (v as number | null))

// The seller sends a photo of her face (no identity document is kept); it waits for an 'articles' admin.
// A new photo replaces the previous one, which is deleted (no stale copies kept around).
export async function submitIdentityAs(payload: Payload, user: User | null, file: unknown): Promise<Result> {
  if (!user) return { ok: false, error: 'Connecte-toi.' }
  if (user.identityStatus === 'vérifiée') return { ok: false, error: 'Ton identité est déjà vérifiée.' }
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: 'Ajoute une photo de ton visage.' }
  if (!IMAGE_TYPES.includes(file.type)) return { ok: false, error: 'Envoie une photo (JPEG, PNG, WebP ou HEIC).' }
  if (file.size > MAX_BYTES) return { ok: false, error: 'La photo doit faire moins de 10 Mo.' }

  const media = await payload.create({
    collection: 'media',
    data: { alt: 'Photo du visage', usage: 'identite' },
    file: { data: Buffer.from(await file.arrayBuffer()), name: file.name, mimetype: file.type, size: file.size },
    user,
    overrideAccess: false,
  })
  try {
    const previous = await withTransaction(payload, async (req) => {
      const me = await payload.findByID({ collection: 'users', id: user.id, depth: 0, overrideAccess: true, req })
      await payload.update({
        collection: 'users',
        id: user.id,
        data: { identityDocument: media.id, identityStatus: 'à vérifier' },
        overrideAccess: true,
        req,
      })
      await notifyAdmins(req, 'articles', {
        kind: 'identite',
        message: `Photo d’identité à vérifier : ${user.sellerLabel || user.email}`,
        link: '/admin',
      })
      return idOf(me.identityDocument)
    })
    if (previous) await payload.delete({ collection: 'media', id: previous, overrideAccess: true })
  } catch (error) {
    await payload.delete({ collection: 'media', id: media.id, overrideAccess: true })
    throw error
  }
  return { ok: true }
}

export type IdentityDecision = 'vérifiée' | 'refusée'

// An 'articles' admin accepts or refuses a document waiting for review; the seller is told either way.
export async function reviewIdentityAs(
  payload: Payload,
  admin: User | null,
  sellerId: unknown,
  decision: unknown,
): Promise<Result> {
  if (!userHasPermission(admin, 'articles')) return { ok: false, error: 'Accès réservé à l’équipe.' }
  if (decision !== 'vérifiée' && decision !== 'refusée') return { ok: false, error: 'Décision inconnue.' }
  const id = Number(sellerId)
  if (!Number.isInteger(id) || id <= 0) return { ok: false, error: 'Compte introuvable.' }
  return withTransaction(payload, async (req) => {
    // Conditional update: two admins deciding at once cannot both win.
    const { docs } = await payload.update({
      collection: 'users',
      where: { and: [{ id: { equals: id } }, { identityStatus: { equals: 'à vérifier' } }] },
      data: { identityStatus: decision },
      overrideAccess: true,
      req,
    })
    if (docs.length === 0) return { ok: false as const, error: 'Cette pièce n’est plus en attente de vérification.' }
    await notifyUser(req, id, {
      kind: 'identite',
      message:
        decision === 'vérifiée'
          ? 'Ton identité est vérifiée : tes articles peuvent être publiés.'
          : 'Ta photo a été refusée. Envoie une nouvelle photo de ton visage, nette et bien éclairée.',
      link: '/compte/vendeur',
    })
    return { ok: true as const }
  }).then(async (r) => {
    if (r.ok) await logAction(payload, admin, `${decision === 'vérifiée' ? 'Vérifié' : 'Refusé'} la photo d’identité de ${await sellerName(payload, id)}`)
    return r
  })
}

const sellerName = async (payload: Payload, id: number) => {
  const u = await payload.findByID({ collection: 'users', id, depth: 0, disableErrors: true, overrideAccess: true })
  return u ? actorName(u) : `compte n° ${id}`
}

export type PendingIdentity = {
  userId: string
  label: string
  email: string
  documentUrl: string
  sentAt: string
}

// Documents waiting for review, oldest first, for the admins' dashboard.
export async function getPendingIdentitiesAs(payload: Payload, admin: User | null): Promise<PendingIdentity[]> {
  if (!userHasPermission(admin, 'articles')) throw new Error('Accès réservé à l’équipe.')
  const { docs } = await payload.find({
    collection: 'users',
    where: { identityStatus: { equals: 'à vérifier' } },
    sort: 'updatedAt',
    depth: 1,
    limit: 0,
    overrideAccess: true,
  })
  return docs.map((u) => {
    const doc = typeof u.identityDocument === 'object' ? u.identityDocument : null
    return {
      userId: String(u.id),
      label: u.sellerLabel || [u.firstName, u.lastName].filter(Boolean).join(' ') || u.email,
      email: u.email,
      documentUrl: doc?.url ?? '',
      sentAt: u.updatedAt,
    }
  })
}
