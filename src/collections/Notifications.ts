import type { CollectionConfig } from 'payload'

import { userIsAdmin } from '@/access/isAdmin'

// Bell notifications on the site. Created by server code only; the recipient may only mark them as read.
export const Notifications: CollectionConfig = {
  slug: 'notifications',
  labels: { singular: 'Notification', plural: 'Notifications' },
  admin: { useAsTitle: 'message', defaultColumns: ['recipient', 'kind', 'message', 'readAt'] },
  defaultSort: '-createdAt',
  access: {
    read: ({ req: { user } }) => (userIsAdmin(user) ? true : user ? { recipient: { equals: user.id } } : false),
    create: () => false,
    update: ({ req: { user } }) => (user ? { recipient: { equals: user.id } } : false),
    delete: ({ req: { user } }) => userIsAdmin(user),
  },
  fields: [
    {
      name: 'recipient',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      index: true,
      access: { update: () => false },
    },
    {
      name: 'kind',
      type: 'select',
      required: true,
      options: [
        { label: 'Article', value: 'article' },
        { label: 'Commande', value: 'commande' },
      ],
      access: { update: () => false },
    },
    { name: 'message', type: 'text', required: true, access: { update: () => false } },
    { name: 'link', type: 'text', access: { update: () => false } },
    { name: 'readAt', label: 'Lue le', type: 'date' },
  ],
}
