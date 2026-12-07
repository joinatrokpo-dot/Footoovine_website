import type { CollectionConfig } from 'payload'

import { hasPermission } from '@/access/isAdmin'

// A member's report about a seller, from one of their listings. Created by server code only (reportSeller).
export const SellerReports: CollectionConfig = {
  slug: 'seller-reports',
  labels: { singular: 'Signalement', plural: 'Signalements' },
  admin: { defaultColumns: ['seller', 'article', 'reason', 'status', 'createdAt'] },
  defaultSort: '-createdAt',
  access: {
    read: hasPermission('articles'),
    create: () => false,
    update: hasPermission('articles'),
    delete: () => false,
  },
  fields: [
    { name: 'article', label: 'Article', type: 'relationship', relationTo: 'articles', required: true, index: true },
    { name: 'seller', label: 'Vendeur', type: 'relationship', relationTo: 'users', required: true, index: true },
    { name: 'reporter', label: 'Signalé par', type: 'relationship', relationTo: 'users', required: true, index: true },
    { name: 'reason', label: 'Raison', type: 'text', required: true },
    { name: 'details', label: 'Détails', type: 'textarea' },
    {
      name: 'status',
      label: 'Statut',
      type: 'select',
      required: true,
      defaultValue: 'ouvert',
      index: true,
      options: [
        { label: 'Ouvert', value: 'ouvert' },
        { label: 'Traité', value: 'traité' },
      ],
    },
  ],
}
