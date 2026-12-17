import type { PayloadRequest } from 'payload'

import type { AdminPermission } from '@/access/isAdmin'
import { schedulePush } from '@/lib/push'
import type { Notification } from '@/payload-types'

type Notice = { kind: Notification['kind']; message: string; link?: string; order?: number }

// Runs inside the caller's request so notifications commit or roll back with the change that caused them.
export async function notifyUser(req: PayloadRequest, recipient: number, notice: Notice) {
  const { id } = await req.payload.create({ collection: 'notifications', data: { recipient, ...notice }, req })
  schedulePush(req.payload, id)
}

export async function notifyAdmins(req: PayloadRequest, permission: AdminPermission, notice: Notice) {
  const { docs } = await req.payload.find({
    collection: 'users',
    where: { and: [{ roles: { in: ['admin'] } }, { adminPermissions: { in: [permission] } }] },
    limit: 0,
    depth: 0,
    req,
  })
  for (const admin of docs) await notifyUser(req, admin.id, notice)
}
