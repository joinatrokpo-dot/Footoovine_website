import type { Payload, Where } from 'payload'

import { toCatalogArticle } from '@/lib/data/catalog'
import type { CatalogArticle } from '@/lib/prototype-data'
import type { Article, User } from '@/payload-types'

export const LOGIN_FOR_FAVORITE = 'Connecte-toi pour ajouter un coup de cœur.'

type ToggleResult = { ok: true; favorite: boolean } | { ok: false; error: string; needsLogin?: true }

const mine = (user: User, article?: number): Where => ({
  and: [{ user: { equals: user.id } }, ...(article ? [{ article: { equals: article } }] : [])],
})

// Adds or removes the coup de cœur. Only on a published article the member can see.
export async function toggleFavoriteAs(payload: Payload, user: User | null, articleId: unknown): Promise<ToggleResult> {
  if (!user) return { ok: false, error: LOGIN_FOR_FAVORITE, needsLogin: true }
  const id = Number(articleId)
  const article =
    Number.isInteger(id) && id > 0
      ? await payload.findByID({ collection: 'articles', id, depth: 0, user, overrideAccess: false, disableErrors: true })
      : null
  if (!article || article.status !== 'Publié') return { ok: false, error: 'Article introuvable.' }

  const removed = await payload.delete({ collection: 'favorites', where: mine(user, id), overrideAccess: true })
  if (removed.docs.length > 0) return { ok: true, favorite: false }
  try {
    await payload.create({ collection: 'favorites', data: { user: user.id, article: id }, overrideAccess: true })
  } catch (err) {
    // A double click raced us: the unique (user, article) index already holds the row.
    const again = await payload.count({ collection: 'favorites', where: mine(user, id), overrideAccess: true })
    if (again.totalDocs === 0) throw err
  }
  return { ok: true, favorite: true }
}

const myFavorites = (payload: Payload, user: User, depth: number) =>
  payload.find({ collection: 'favorites', where: mine(user), depth, pagination: false, overrideAccess: true })

// The member's coups de cœur still on sale, most recent first.
export async function getMyFavoritesWith(payload: Payload, user: User | null): Promise<CatalogArticle[]> {
  if (!user) return []
  const { docs } = await myFavorites(payload, user, 2)
  return docs.flatMap((f) => {
    const a = f.article as Article | null
    return a && typeof a === 'object' && a.status === 'Publié' && !a.sold ? [toCatalogArticle(a)] : []
  })
}

// Article ids, to fill the hearts on the catalogue. Empty when signed out.
export async function getMyFavoriteIdsWith(payload: Payload, user: User | null): Promise<string[]> {
  if (!user) return []
  const { docs } = await myFavorites(payload, user, 0)
  return docs.flatMap((f) => (f.article ? [String(typeof f.article === 'object' ? f.article.id : f.article)] : []))
}
