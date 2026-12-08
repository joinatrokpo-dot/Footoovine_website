'use server'

import config from '@payload-config'
import { login as payloadLogin, logout as payloadLogout } from '@payloadcms/next/auth'

import {
  type RegisterInput,
  registerWith,
  requestPasswordResetWith,
  resetPasswordWith,
  updatePayoutDetailsAs,
} from '@/lib/account'
import { getPayloadClient, getSession } from '@/lib/payload'
import { CAPTCHA_ERROR, checkTurnstile } from '@/lib/turnstile'

const FAILED = { ok: false as const, error: 'E-mail ou mot de passe incorrect.' }

// Sets the httpOnly `payload-token` cookie. One message for every failure, so it never tells whether the e-mail exists.
export async function login(input: { email: string; password: string }) {
  const email = typeof input?.email === 'string' ? input.email.trim().toLowerCase() : ''
  const password = typeof input?.password === 'string' ? input.password : ''
  if (!email || !password) return FAILED
  try {
    await payloadLogin({ collection: 'users', config, email, password })
    return { ok: true as const }
  } catch {
    return FAILED
  }
}

export async function register(input: {
  firstName: string
  lastName: string
  email: string
  phone: string
  password: string
  turnstileToken?: string
}) {
  if (!(await checkTurnstile(input?.turnstileToken))) return { ok: false as const, error: CAPTCHA_ERROR }
  const res = await registerWith(await getPayloadClient(), input as RegisterInput)
  if (!res.ok) return res
  return login({ email: res.email!, password: input.password })
}

export async function logout() {
  await payloadLogout({ config })
  return { ok: true as const }
}

export async function updatePayoutDetails(input: {
  mobileMoneyNumber: string
  currentPassword: string
}) {
  const { payload, user } = await getSession()
  return updatePayoutDetailsAs(payload, user, input)
}

// « Mot de passe oublié » : e-mail with a link to /mot-de-passe/nouveau?token=…
export async function requestPasswordReset(input: { email: string }) {
  return requestPasswordResetWith(await getPayloadClient(), input)
}

// New password from the e-mailed link, then signs the user in.
export async function resetPassword(input: { token: string; password: string }) {
  const res = await resetPasswordWith(await getPayloadClient(), input)
  if (!res.ok) return res
  return login({ email: res.email!, password: input.password })
}
