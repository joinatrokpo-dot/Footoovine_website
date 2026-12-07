'use server'

import config from '@payload-config'
import { headers } from 'next/headers'
import { getPayload } from 'payload'

import { placeOrderAs, type Delivery, type PlaceOrderResult } from '@/lib/orders/placeOrder'

// Server Action for the cart. The buyer comes from the session cookie, never from the request body.
export async function placeOrder(input: {
  articleIds: string[]
  delivery: Delivery
}): Promise<PlaceOrderResult> {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })
  return placeOrderAs(payload, user, input)
}
