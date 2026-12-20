import type { GlobalConfig } from 'payload'

import { hasPermission } from '@/access/isAdmin'

export const Settings: GlobalConfig = {
  slug: 'settings',
  label: 'Réglages',
  access: {
    read: () => true,
    update: hasPermission('reglages'),
  },
  fields: [
    {
      name: 'commissionRate',
      label: 'Commission Footoovine (%)',
      type: 'number',
      required: true,
      defaultValue: 30,
      min: 0,
      max: 100,
      admin: { description: 'Part prélevée sur le prix de l’article (hors livraison). Le vendeur reçoit le reste.' },
    },
    {
      // No longer used: the buyer pays the courier. Column kept so no migration drops it.
      name: 'deliveryFeeFcfa',
      label: 'Frais de livraison (FCFA)',
      type: 'number',
      required: true,
      defaultValue: 1000,
      admin: { hidden: true },
    },
  ],
}
