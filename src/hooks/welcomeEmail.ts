import type { CollectionAfterLoginHook } from 'payload'

import { userIsAdmin } from '@/access/isAdmin'
import { sendMailAfterResponse } from '@/lib/email/send'
import type { User } from '@/payload-types'

// Sign-ins are counted since then: an older account with no counted sign-in is not new.
const LOGINS_COUNTED_SINCE = new Date('2026-12-10T12:00:00+01:00')

// Welcome e-mail on the very first sign-in (registration signs in too). Runs before recordLogin counts this one.
// Team accounts already get their own e-mail (notifyAdminGranted). Never blocks or fails the login.
// Sent with after(): once the login is answered, so it never holds the login's database transaction.
export const welcomeEmail: CollectionAfterLoginHook<User> = async ({ req, user }) => {
  if (userIsAdmin(user) || new Date(user.createdAt) < LOGINS_COUNTED_SINCE) return
  try {
    const { totalDocs } = await req.payload.count({ collection: 'logins', where: { user: { equals: user.id } }, req })
    if (totalDocs > 0) return
  } catch (err) {
    req.payload.logger.error({ err }, `Bienvenue : connexions de ${user.email} illisibles`)
    return
  }
  const countLogins = async () =>
    (await req.payload.count({ collection: 'logins', where: { user: { equals: user.id } } })).totalDocs
  await sendMailAfterResponse(
    req.payload,
    {
      to: user.email,
      firstName: user.firstName,
      subject: 'Bienvenue sur Footoovine',
      paragraphs: [
        'Bienvenue sur <strong>Footoovine</strong> ! Ton compte est prêt : un seul compte pour acheter et vendre.',
        'Donne une seconde vie aux pièces que tu n’utilises plus, ou trouve ta prochaine pépite dans le catalogue.',
      ],
      button: { label: 'Découvrir le catalogue', path: '/catalogue' },
    },
    // Once committed, this login is counted. None means it was rolled back (or not counted): the next login welcomes.
    // shortcut: two first logins at the same instant both send a welcome; add a welcomedAt field if that matters.
    async () => {
      if ((await countLogins()) > 0) return true
      req.payload.logger.warn(`Bienvenue reportée : aucune connexion enregistrée pour ${user.email}`)
      return false
    },
  )
}
