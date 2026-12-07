import { sql } from '@payloadcms/db-postgres'
import type { Payload } from 'payload'

import { notifyAdmins } from '@/lib/notify'
import { withTransaction } from '@/lib/transaction'
import type { User } from '@/payload-types'

type Result = { ok: true } | { ok: false; error: string }

const idOf = (v: unknown) => (v && typeof v === 'object' && 'id' in v ? v.id : v)
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

export async function reportSellerAs(
  payload: Payload,
  user: User | null,
  input: { articleId?: unknown; reason?: unknown; details?: unknown },
): Promise<Result> {
  if (!user) return { ok: false, error: 'Connectez-vous pour signaler un vendeur.' }
  const reason = text(input.reason, 200)
  if (!reason) return { ok: false, error: 'Indiquez la raison du signalement.' }
  const id = Number(input.articleId)
  // Read with the member's own rights: only listings they can see can be reported.
  const article =
    Number.isInteger(id) && id > 0
      ? await payload.findByID({
          collection: 'articles',
          id,
          depth: 0,
          user,
          overrideAccess: false,
          disableErrors: true,
        })
      : null
  if (!article) return { ok: false, error: 'Article introuvable.' }
  const seller = idOf(article.seller) as number
  if (seller === user.id)
    return { ok: false, error: 'Vous ne pouvez pas signaler votre propre annonce.' }

  const created = await withTransaction(payload, async (req, db) => {
    // Row lock on the article: two simultaneous reports by the same member cannot both pass the check below.
    await db.execute(sql`SELECT id FROM articles WHERE id = ${article.id} FOR UPDATE`)
    const { totalDocs } = await payload.count({
      collection: 'seller-reports',
      where: {
        and: [
          { article: { equals: article.id } },
          { reporter: { equals: user.id } },
          { status: { equals: 'ouvert' } },
        ],
      },
      req,
    })
    if (totalDocs > 0) return false
    await payload.create({
      collection: 'seller-reports',
      data: {
        article: article.id,
        seller,
        reporter: user.id,
        reason,
        details: text(input.details, 2000) || undefined,
        status: 'ouvert',
      },
      req,
    })
    await notifyAdmins(req, 'articles', {
      kind: 'signalement',
      message: `Signalement du vendeur de « ${article.title} » : ${reason}.`,
      link: `/admin`,
    })
    return true
  })
  return created ? { ok: true } : { ok: false, error: 'Vous avez déjà signalé cette annonce.' }
}
