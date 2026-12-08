import type { Access, CollectionConfig, Where } from 'payload'

import { userHasPermission } from '@/access/isAdmin'

const articlePhotos: Where = { usage: { equals: 'article' } }
// `public` is kept by the Articles hooks: true only while a published article holds the photo.
const publishedPhotos: Where = { and: [articlePhotos, { public: { equals: true } }] }

const read: Access = ({ req: { user } }) => {
  if (userHasPermission(user, 'reclamations')) return true
  if (!user) return publishedPhotos
  const own: Where = { owner: { equals: user.id } }
  // 'articles' admins moderate pending listings, so they see every article photo.
  if (userHasPermission(user, 'articles')) return { or: [articlePhotos, own] }
  return { or: [publishedPhotos, own] }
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
      name: 'public',
      label: 'Visible par tous',
      type: 'checkbox',
      defaultValue: false,
      index: true,
      // Set by the server only (Articles hooks), never by a client.
      access: { create: () => false, update: () => false },
      admin: { readOnly: true, description: 'Automatique : cochée tant que la photo illustre un article publié.' },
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
