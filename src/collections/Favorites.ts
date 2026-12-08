import type { CollectionConfig } from 'payload'

// A member's « coup de cœur » on an article. Written by server code only (toggleFavorite), read by its owner.
export const Favorites: CollectionConfig = {
  slug: 'favorites',
  labels: { singular: 'Coup de cœur', plural: 'Coups de cœur' },
  admin: { defaultColumns: ['user', 'article', 'createdAt'] },
  defaultSort: '-createdAt',
  indexes: [{ fields: ['user', 'article'], unique: true }],
  access: {
    read: ({ req: { user } }) => (user ? { user: { equals: user.id } } : false),
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  fields: [
    { name: 'user', label: 'Membre', type: 'relationship', relationTo: 'users', required: true, index: true },
    { name: 'article', label: 'Article', type: 'relationship', relationTo: 'articles', required: true, index: true },
  ],
}
