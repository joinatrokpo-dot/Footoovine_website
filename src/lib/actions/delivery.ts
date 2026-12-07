'use server'

import config from '@payload-config'
import { headers } from 'next/headers'
import { getPayload } from 'payload'

import { markDeliverySentAs } from '@/lib/orders/delivery'

// Seller's "Livraison envoyée" button. The seller comes from the session cookie.
export async function markDeliverySent(orderId: string) {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })
  const id = Number(orderId)
  if (!Number.isInteger(id) || id <= 0)
    return { ok: false as const, error: 'Commande introuvable.' }
  return markDeliverySentAs(payload, user, id)
}
