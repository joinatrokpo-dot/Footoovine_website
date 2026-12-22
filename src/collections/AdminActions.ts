import type { CollectionConfig } from 'payload'

import { hasPermission } from '@/access/isAdmin'

// Who in the team did what (« Publié par Yasmine »). Written by logAction only, never edited.
// `actorName` keeps the name even once the account is deleted.
export const AdminActions: CollectionConfig = {
  slug: 'admin-actions',
  labels: { singular: 'Action de l’équipe', plural: 'Historique' },
  admin: { useAsTitle: 'action', defaultColumns: ['actorName', 'action', 'createdAt'] },
  defaultSort: '-createdAt',
  access: {
    read: hasPermission('comptes'),
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  fields: [
    { name: 'actor', label: 'Compte', type: 'relationship', relationTo: 'users', index: true },
    { name: 'actorName', label: 'Par', type: 'text', required: true },
    { name: 'action', label: 'Action', type: 'text', required: true },
    { name: 'link', label: 'Lien', type: 'text' },
  ],
}
