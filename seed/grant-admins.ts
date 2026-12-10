import { randomBytes } from 'node:crypto'

import { getPayload } from 'payload'

import { ADMIN_PERMISSIONS } from '@/access/isAdmin'
import config from '@payload-config'

// ADMINS="a@x.com|Prénom|Nom,b@y.com" pnpm grant-admins   (NO_MAIL=1: set up only, no e-mail)
// Each address becomes admin with every permission except "comptes" (only the main admin names admins).
// A missing account is created with a random password; the notifyAdminGranted e-mail lets the person choose one.
const admins = (process.env.ADMINS ?? '')
  .split(',')
  .map((entry) => entry.split('|').map((part) => part.trim()))
  .filter(([email]) => email)
if (admins.length === 0) throw new Error('ADMINS est vide.')

const payload = await getPayload({ config })
const permissions = ADMIN_PERMISSIONS.map((p) => p.value).filter((p) => p !== 'comptes')
const context = { noAdminMail: process.env.NO_MAIL === '1' }

for (const [rawEmail, firstName, lastName] of admins) {
  const email = rawEmail.toLowerCase()
  const { docs } = await payload.find({
    collection: 'users',
    where: { email: { equals: email } },
    limit: 1,
  })
  const existing = docs[0]
  if (existing?.adminPermissions?.includes('comptes')) {
    console.log(`${email} : administratrice principale, inchangée.`)
    continue
  }
  const data = {
    roles: ['membre', 'admin'] as ('membre' | 'admin')[],
    adminPermissions: permissions,
    ...(firstName && !existing?.firstName ? { firstName } : {}),
    ...(lastName && !existing?.lastName ? { lastName } : {}),
  }
  if (existing) await payload.update({ collection: 'users', id: existing.id, data, context })
  else
    await payload.create({
      collection: 'users',
      data: { email, password: randomBytes(24).toString('base64url'), ...data },
      context,
    })
  console.log(
    `${email} : admin${existing ? '' : ' (compte créé)'}${context.noAdminMail ? ', sans e-mail' : ''}.`,
  )
}
process.exit(0)
