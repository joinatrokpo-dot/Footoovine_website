'use server'

import { toggleFavoriteAs } from '@/lib/favorites'
import { getSession } from '@/lib/payload'

// Signed out → { ok: false, needsLogin: true }: send the visitor to /connexion?next=…
export async function toggleFavorite(articleId: string) {
  const { payload, user } = await getSession()
  return toggleFavoriteAs(payload, user, articleId)
}
