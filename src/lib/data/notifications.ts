import config from '@payload-config'
import { headers } from 'next/headers'
import { getPayload } from 'payload'

export type BellNotification = {
  id: string
  message: string
  link?: string
  createdAt: string
  read: boolean
}

// Reads the signed-in member's 30 latest notifications (for the bell); empty when signed out.
export async function getNotifications(): Promise<BellNotification[]> {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })
  if (!user) return []
  const { docs } = await payload.find({
    collection: 'notifications',
    where: { recipient: { equals: user.id } },
    sort: '-createdAt',
    limit: 30,
    depth: 0,
    user,
    overrideAccess: false,
  })
  return docs.map((n) => ({
    id: String(n.id),
    message: n.message,
    link: n.link ?? undefined,
    createdAt: n.createdAt,
    read: Boolean(n.readAt),
  }))
}
