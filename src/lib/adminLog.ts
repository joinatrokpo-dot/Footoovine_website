import type { Payload } from 'payload'

import type { User } from '@/payload-types'

export const actorName = (u: User) => [u.firstName, u.lastName].filter(Boolean).join(' ') || u.email

// Records a team action for the « Historique » tab. Called after the action succeeded; a failure never undoes it.
export async function logAction(payload: Payload, user: User | null, action: string, link?: string) {
  if (!user) return
  try {
    await payload.create({ collection: 'admin-actions', data: { actor: user.id, actorName: actorName(user), action, link } })
  } catch (err) {
    payload.logger.error({ err }, `Action non journalisée : ${action}`)
  }
}
