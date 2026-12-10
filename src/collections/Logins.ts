import type { CollectionConfig } from 'payload'

import { hasPermission } from '@/access/isAdmin'

// One row per sign-in, for the main admin's charts. Written by the afterLogin hook only.
// `user` is optional so deleting an account keeps its past logins in the counts.
export const Logins: CollectionConfig = {
  slug: 'logins',
  labels: { singular: 'Connexion', plural: 'Connexions' },
  admin: { defaultColumns: ['user', 'createdAt'] },
  defaultSort: '-createdAt',
  access: {
    read: hasPermission('comptes'),
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  fields: [{ name: 'user', label: 'Compte', type: 'relationship', relationTo: 'users', index: true }],
}
