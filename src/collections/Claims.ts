import type { Access, CollectionConfig, Where } from 'payload'

import { hasPermission, userHasPermission } from '@/access/isAdmin'
import { CLAIM_MOTIFS } from '@/lib/prototype-data'

const read: Access = ({ req: { user } }): boolean | Where => {
  if (userHasPermission(user, 'reclamations')) return true
  return user ? { buyer: { equals: user.id } } : false
}

// Claims and non-delivery alerts. Created by server code only (submitClaim / respondToDelivery).
export const Claims: CollectionConfig = {
  slug: 'claims',
  labels: { singular: 'Réclamation', plural: 'Réclamations' },
  admin: { defaultColumns: ['order', 'type', 'motif', 'status', 'createdAt'] },
  defaultSort: '-createdAt',
  access: {
    read,
    create: () => false,
    update: hasPermission('reclamations'),
    delete: () => false,
  },
  fields: [
    { name: 'order', label: 'Commande', type: 'relationship', relationTo: 'orders', required: true, index: true },
    { name: 'buyer', label: 'Client(e)', type: 'relationship', relationTo: 'users', required: true, index: true },
    {
      name: 'type',
      type: 'select',
      required: true,
      options: [
        { label: 'Réclamation', value: 'reclamation' },
        { label: 'Colis non reçu (alerte)', value: 'non_reception' },
      ],
    },
    { name: 'motif', type: 'select', options: [...CLAIM_MOTIFS] },
    { name: 'description', type: 'textarea', required: true },
    { name: 'photos', type: 'upload', relationTo: 'media', hasMany: true },
    {
      name: 'status',
      label: 'Statut',
      type: 'select',
      required: true,
      defaultValue: 'ouverte',
      index: true,
      options: [
        { label: 'Ouverte', value: 'ouverte' },
        { label: 'Résolue : reversement au vendeur', value: 'résolue_reversement' },
        { label: "Résolue : remboursement du/de la client(e)", value: 'résolue_remboursement' },
      ],
    },
    { name: 'adminNote', label: "Note de l'équipe", type: 'textarea' },
  ],
}
