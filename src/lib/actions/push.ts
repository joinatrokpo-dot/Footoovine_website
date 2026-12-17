'use server'

import { getSession } from '@/lib/payload'
import { deletePushSubscriptionAs, savePushSubscriptionAs } from '@/lib/push'

// The member always comes from the session cookie.
export async function savePushSubscription(subscription: unknown) {
  const { payload, user } = await getSession()
  return savePushSubscriptionAs(payload, user, subscription)
}

export async function deletePushSubscription(endpoint: string) {
  const { payload, user } = await getSession()
  return deletePushSubscriptionAs(payload, user, endpoint)
}
