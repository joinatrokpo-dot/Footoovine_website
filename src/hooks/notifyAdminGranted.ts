import type { CollectionAfterChangeHook } from 'payload'

import { userIsAdmin } from '@/access/isAdmin'
import { escape } from '@/lib/email/resetPassword'
import { siteUrl } from '@/lib/site'
import type { User } from '@/payload-types'

// When an account becomes admin (created as admin, or promoted in /cms), it gets an e-mail with the way in.
// A mail failure is logged and never undoes the change.
export const notifyAdminGranted: CollectionAfterChangeHook<User> = async ({
  doc,
  previousDoc,
  operation,
  req,
}) => {
  if (!userIsAdmin(doc) || (operation === 'update' && userIsAdmin(previousDoc))) return doc
  // The very first account is the owner, made admin automatically: no "welcome to the team" e-mail.
  if (req.context.firstAccount) return doc
  // seed/grant-admins.ts with NO_MAIL=1: the account is set up now, the e-mail goes later.
  if (req.context.noAdminMail) return doc
  const site = siteUrl()
  const isNew = operation === 'create'
  // A new account has a password nobody knows: the link lets the person choose one first.
  const link = isNew
    ? `${site}/mot-de-passe/oublie?email=${encodeURIComponent(doc.email)}`
    : `${site}/connexion?next=/admin`
  const name = doc.firstName ? ` ${escape(doc.firstName)}` : ''
  const html = `<!doctype html><html lang="fr"><body style="font-family:Arial,sans-serif;color:#1E1A24;line-height:1.5">
<p>Bonjour${name},</p>
<p>Tu fais désormais partie de l'équipe <strong>Footoovine</strong> : tu as accès à l'espace admin pour valider les articles et suivre les commandes.</p>
${isNew ? '<p>Un compte a été créé pour toi avec cette adresse. Commence par choisir ton mot de passe :</p>' : '<p>Connecte-toi avec ton compte habituel :</p>'}
<p><a href="${link}" style="display:inline-block;background:#4B4163;color:#fff;padding:12px 20px;border-radius:999px;text-decoration:none;font-weight:bold">${isNew ? 'Choisir mon mot de passe' : "Ouvrir l'espace admin"}</a></p>
<p>Ensuite, l'espace admin est ici : <a href="${site}/admin">${site}/admin</a></p>
<p style="font-size:13px;color:#6B6573">Shop. Sell. Slay. · Si tu ne t'attendais pas à ce message, réponds simplement à cet e-mail.</p>
</body></html>`
  try {
    await req.payload.sendEmail({
      to: doc.email,
      subject: 'Bienvenue dans l’équipe Footoovine',
      html,
    })
  } catch (err) {
    req.payload.logger.error({ err }, `E-mail « nouvel admin » non envoyé à ${doc.email}`)
  }
  return doc
}
