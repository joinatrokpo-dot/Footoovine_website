'use server'

import config from '@payload-config'
import { headers } from 'next/headers'
import { getPayload } from 'payload'

import { respondToDeliveryAs, submitClaimAs } from '@/lib/orders/buyerReturn'
import type { BuyerReturnChoice } from '@/lib/rules/payoutDecision'
import { CAPTCHA_ERROR, checkTurnstile } from '@/lib/turnstile'

// The buyer always comes from the session cookie, never from the request body.
const session = async () => {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })
  return { payload, user }
}

export async function respondToDelivery(orderId: string, choice: BuyerReturnChoice) {
  const { payload, user } = await session()
  return respondToDeliveryAs(payload, user, orderId, choice)
}

export async function submitClaim(input: {
  orderId: string
  motif: string
  description: string
  photoIds: string[]
  turnstileToken?: string
}) {
  if (!(await checkTurnstile(input?.turnstileToken))) return { ok: false as const, error: CAPTCHA_ERROR }
  const { payload, user } = await session()
  return submitClaimAs(payload, user, input)
}
