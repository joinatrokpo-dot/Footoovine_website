import config from '@payload-config'
import { headers } from 'next/headers'
import { notFound, redirect } from 'next/navigation'
import { getPayload } from 'payload'

import { type AdminPermission, userHasPermission, userIsAdmin } from '@/access/isAdmin'

export const getPayloadClient = () => getPayload({ config })

// The user always comes from the session cookie, never from the request body.
export async function getSession() {
  const payload = await getPayloadClient()
  const { user } = await payload.auth({ headers: await headers() })
  return { payload, user }
}

export const getCurrentUser = async () => (await getSession()).user

// Guard for the site's admin pages: signed out → login page, signed in without the right → 404.
export async function requireAdmin(permission?: AdminPermission) {
  const user = await getCurrentUser()
  if (!user) redirect('/connexion')
  if (permission ? !userHasPermission(user, permission) : !userIsAdmin(user)) notFound()
  return user
}
