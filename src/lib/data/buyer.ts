import type { Payload } from 'payload'

import { toOrderRecord } from '@/lib/orders/record'
import { getSession } from '@/lib/payload'
import type { OrderRecord } from '@/lib/prototype-data'
import type { Claim, Order, User } from '@/payload-types'

const idOf = (v: unknown) => (v && typeof v === 'object' && 'id' in v ? v.id : v)

export type MyClaim = {
  id: string
  orderId: string
  orderNumber: string
  type: Claim['type']
  motif?: string
  description: string
  status: Claim['status']
  createdAt: string
}

const myClaims = (payload: Payload, user: User) =>
  payload
    .find({
      collection: 'claims',
      where: { buyer: { equals: user.id } },
      sort: '-createdAt',
      depth: 1,
      limit: 0,
    })
    .then((r) => r.docs)

export async function getMyOrdersAs(payload: Payload, user: User | null): Promise<OrderRecord[]> {
  if (!user) return []
  const [{ docs }, claims] = await Promise.all([
    payload.find({
      collection: 'orders',
      where: { buyer: { equals: user.id } },
      sort: '-createdAt',
      depth: 1,
      limit: 0,
    }),
    myClaims(payload, user),
  ])
  return docs.map((o) =>
    toOrderRecord(
      o,
      claims.find((c) => idOf(c.order) === o.id),
    ),
  )
}

export async function getMyClaimsAs(payload: Payload, user: User | null): Promise<MyClaim[]> {
  if (!user) return []
  return (await myClaims(payload, user)).map((c) => {
    const order = typeof c.order === 'object' ? (c.order as Order) : null
    return {
      id: String(c.id),
      orderId: String(idOf(c.order)),
      orderNumber: order?.number ?? '',
      type: c.type,
      motif: c.motif ?? undefined,
      description: c.description,
      status: c.status,
      createdAt: c.createdAt,
    }
  })
}

export const getMyOrders = async () => {
  const s = await getSession()
  return getMyOrdersAs(s.payload, s.user)
}
export const getMyClaims = async () => {
  const s = await getSession()
  return getMyClaimsAs(s.payload, s.user)
}
