import { getMyFavoriteIdsWith, getMyFavoritesWith } from '@/lib/favorites'
import { getSession } from '@/lib/payload'

export async function getMyFavorites() {
  const { payload, user } = await getSession()
  return getMyFavoritesWith(payload, user)
}

export async function getMyFavoriteIds() {
  const { payload, user } = await getSession()
  return getMyFavoriteIdsWith(payload, user)
}
