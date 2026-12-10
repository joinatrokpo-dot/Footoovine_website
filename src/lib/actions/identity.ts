'use server'

import { getPayloadClient, getSession, requireAdmin } from '@/lib/payload'
import { reviewIdentityAs, submitIdentityAs } from '@/lib/identity'

// The seller always comes from the session cookie.
export async function submitIdentity(form: FormData) {
  const { payload, user } = await getSession()
  return submitIdentityAs(payload, user, form.get('document'))
}

export async function reviewIdentity(sellerId: string, decision: 'vérifiée' | 'refusée') {
  return reviewIdentityAs(await getPayloadClient(), await requireAdmin('articles'), sellerId, decision)
}

