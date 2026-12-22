import { type Access, type CollectionConfig, type Where } from 'payload'

import { userHasPermission } from '@/access/isAdmin'

const articlePhotos: Where = { usage: { equals: 'article' } }
const claimPhotos: Where = { usage: { equals: 'reclamation' } }
// Identity documents: seen by their owner and by the 'articles' admins who check sellers, never public.
const identityDocs: Where = { usage: { equals: 'identite' } }
// `public` is kept by the Articles hooks: true only while a published article holds the photo.
const publishedPhotos: Where = { and: [articlePhotos, { public: { equals: true } }] }

const read: Access = ({ req: { user } }) => {
  if (!user) return publishedPhotos
  const visible: Where[] = [{ owner: { equals: user.id } }]
  // 'articles' admins moderate pending listings and check identities.
  if (userHasPermission(user, 'articles')) visible.push(articlePhotos, identityDocs)
  else visible.push(publishedPhotos)
  // Claims admins compare evidence with the article's real photos, published or not.
  if (userHasPermission(user, 'reclamations')) visible.push(claimPhotos, articlePhotos)
  return { or: visible }
}

const ownerOrAdmin: Access = ({ req: { user } }): boolean | Where => {
  if (!user) return false
  const allowed: Where[] = [{ owner: { equals: user.id } }]
  // Each team only manages its own kind of photo; identity documents stay with their owner.
  if (userHasPermission(user, 'articles')) allowed.push(articlePhotos)
  if (userHasPermission(user, 'reclamations')) allowed.push(claimPhotos)
  return { or: allowed }
}

export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: 'Photo', plural: 'Photos' },
  admin: { useAsTitle: 'alt', defaultColumns: ['filename', 'alt', 'usage', 'owner'] },
  upload: {
    staticDir: process.env.MEDIA_DIR || 'media',
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/heic', 'image/heif'],
    modifyResponseHeaders: ({ headers }) => {
      headers.set('X-Content-Type-Options', 'nosniff')
      return headers
    },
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
        { label: "Photo d'identité (visage)", value: 'identite' },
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
