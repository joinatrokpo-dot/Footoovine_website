'use server'

import config from '@payload-config'
import { headers } from 'next/headers'
import { getPayload } from 'payload'

import { cancelUnavailableOrderAs } from '@/lib/orders/cancel'

// Admin "Article indisponible" button. The admin comes from the session cookie.
export async function cancelUnavailableOrder(orderId: string) {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })
  const id = Number(orderId)
  if (!Number.isInteger(id) || id <= 0) return { ok: false as const, error: 'Commande introuvable.' }
  return cancelUnavailableOrderAs(payload, user, id)
}
