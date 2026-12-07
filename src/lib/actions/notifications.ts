'use server'

import config from '@payload-config'
import { headers } from 'next/headers'
import { getPayload } from 'payload'

// Access rules on `notifications` restrict the update to the recipient; only readAt is writable.
export async function markNotificationRead(id: string): Promise<{ ok: boolean }> {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })
  const numericId = Number(id)
  if (!user || !Number.isInteger(numericId)) return { ok: false }
  const res = await payload.update({
    collection: 'notifications',
    where: { id: { equals: numericId } },
    data: { readAt: new Date().toISOString() },
    user,
    overrideAccess: false,
  })
  return { ok: res.docs.length === 1 }
}
