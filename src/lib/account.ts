import type { Payload } from 'payload'

import type { User } from '@/payload-types'

type Result = { ok: true } | { ok: false; error: string }

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
export const PHONE = /^\+?[\d\s.-]{8,20}$/
export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export type RegisterInput = {
  firstName?: unknown
  lastName?: unknown
  email?: unknown
  phone?: unknown
  password?: unknown
}

export async function registerWith(
  payload: Payload,
  input: RegisterInput,
): Promise<Result & { email?: string }> {
  const firstName = text(input.firstName, 60)
  const lastName = text(input.lastName, 60)
  const email = text(input.email, 200).toLowerCase()
  const phone = text(input.phone, 20)
  const password = typeof input.password === 'string' ? input.password : ''
  if (!firstName || !lastName) return { ok: false, error: 'Indiquez votre prénom et votre nom.' }
  if (!EMAIL.test(email)) return { ok: false, error: 'Indiquez une adresse e-mail valide.' }
  if (!PHONE.test(phone)) return { ok: false, error: 'Indiquez un numéro de téléphone valide.' }
  if (password.length < 8 || password.length > 200) {
    return { ok: false, error: PASSWORD_ERROR }
  }
  const { totalDocs } = await payload.count({
    collection: 'users',
    where: { email: { equals: email } },
  })
  if (totalDocs > 0)
    return { ok: false, error: 'Un compte existe déjà avec cet e-mail. Connectez-vous.' }
  // Public sign-up: access rules apply, so roles and permissions cannot be set from the form.
  await payload.create({
    collection: 'users',
    data: { firstName, lastName, email, phone, password } as User & { password: string },
    overrideAccess: false,
  })
  return { ok: true, email }
}

const PASSWORD_ERROR = 'Le mot de passe doit contenir au moins 8 caractères.'

// Always the same answer, so the form never tells whether an account exists for this e-mail.
export async function requestPasswordResetWith(payload: Payload, input: { email?: unknown }): Promise<Result> {
  const email = text(input.email, 200).toLowerCase()
  if (!EMAIL.test(email)) return { ok: false, error: 'Indiquez une adresse e-mail valide.' }
  try {
    await payload.forgotPassword({ collection: 'users', data: { email } })
  } catch (err) {
    // Too many requests or a mail failure: logged, but the visitor gets the same answer.
    payload.logger.error({ err }, 'Mot de passe oublié : envoi impossible')
  }
  return { ok: true }
}

export async function resetPasswordWith(
  payload: Payload,
  input: { token?: unknown; password?: unknown },
): Promise<Result & { email?: string }> {
  const token = text(input.token, 200)
  const password = typeof input.password === 'string' ? input.password : ''
  if (password.length < 8 || password.length > 200) return { ok: false, error: PASSWORD_ERROR }
  if (!token) return { ok: false, error: 'Lien invalide ou expiré. Refaites une demande.' }
  try {
    const { user } = await payload.resetPassword({
      collection: 'users',
      data: { token, password },
      overrideAccess: true,
    })
    return { ok: true, email: user.email as string }
  } catch {
    return { ok: false, error: 'Lien invalide ou expiré. Refaites une demande.' }
  }
}

// Sensitive change (CDC §9): the current password is checked again before the payout number changes.
export async function updatePayoutDetailsAs(
  payload: Payload,
  user: User | null,
  input: { mobileMoneyNumber?: unknown; currentPassword?: unknown },
): Promise<Result> {
  if (!user) return { ok: false, error: 'Connectez-vous.' }
  const number = text(input.mobileMoneyNumber, 20)
  if (!PHONE.test(number)) return { ok: false, error: 'Indiquez un numéro Mobile Money valide.' }
  try {
    // shortcut: Payload has no public "check password" call, so a login is used; it also counts failed
    // attempts (lockout) but leaves one extra short-lived session on the account.
    await payload.login({
      collection: 'users',
      data: {
        email: user.email,
        password: typeof input.currentPassword === 'string' ? input.currentPassword : '',
      },
    })
  } catch {
    return { ok: false, error: 'Mot de passe incorrect.' }
  }
  await payload.update({ collection: 'users', id: user.id, data: { payoutMobileMoney: number } })
  return { ok: true }
}
