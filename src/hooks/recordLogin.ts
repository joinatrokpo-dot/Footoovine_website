import type { CollectionAfterLoginHook } from 'payload'

import type { User } from '@/payload-types'

// Counts the sign-in for the main admin's charts. A failure is logged and never blocks the login.
export const recordLogin: CollectionAfterLoginHook<User> = async ({ req, user }) => {
  try {
    await req.payload.create({ collection: 'logins', data: { user: user.id }, req })
  } catch (err) {
    req.payload.logger.error({ err }, `Connexion non comptée pour ${user.email}`)
  }
}
