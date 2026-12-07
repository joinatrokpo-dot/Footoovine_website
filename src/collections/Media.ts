import type { Access, CollectionConfig, Where } from 'payload'

import { userHasPermission } from '@/access/isAdmin'

// shortcut: article photos are readable by anyone, even before the article is published; restrict to
// published articles if pending photos turn out to be sensitive.
const articlePhotos: Where = { usage: { equals: 'article' } }

const read: Access = ({ req: { user } }) => {
  if (userHasPermission(user, 'reclamations')) return true
  if (!user) return articlePhotos
  return { or: [articlePhotos, { owner: { equals: user.id } }] }
}

const ownerOrAdmin: Access = ({ req: { user } }): boolean | Where => {
  if (!user) return false
  if (userHasPermission(user, 'reclamations')) return true
  // 'articles' admins moderate article photos only, never claim evidence.
  if (userHasPermission(user, 'articles')) return { or: [articlePhotos, { owner: { equals: user.id } }] }
  return { owner: { equals: user.id } }
}

export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: 'Photo', plural: 'Photos' },
  admin: { useAsTitle: 'alt', defaultColumns: ['filename', 'alt', 'usage', 'owner'] },
  upload: {
    staticDir: process.env.MEDIA_DIR || 'media',
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/heic', 'image/heif'],
  },
  access: {
    read,
    create: ({ req: { user } }) => Boolean(user),
    update: ownerOrAdmin,
    delete: ownerOrAdmin,
  },
  hooks: {
    beforeChange: [
      ({ data, operation, req }) => {
        // The uploader is always the owner, whatever the client sends.
        if (operation === 'create' && req.user) data.owner = req.user.id
        return data
      },
    ],
  },
  fields: [
    { name: 'alt', label: 'Description de la photo', type: 'text', required: true },
    {
      name: 'usage',
      label: 'Utilisation',
      type: 'select',
      required: true,
      defaultValue: 'article',
      options: [
        { label: "Photo d'article", value: 'article' },
        { label: 'Preuve de réclamation', value: 'reclamation' },
      ],
      access: { update: () => false },
    },
    {
      name: 'owner',
      label: 'Envoyée par',
      type: 'relationship',
      relationTo: 'users',
      index: true,
      access: { update: () => false },
      admin: { readOnly: true },
    },
  ],
}
