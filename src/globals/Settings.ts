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
      // Chosen by the team in /admin (« Pépites du mois »), shown on the /bienvenue intro.
      name: 'pepites',
      label: 'Pépites du mois',
      type: 'relationship',
      relationTo: 'articles',
      hasMany: true,
      maxRows: 3,
      admin: { description: 'Jusqu’à 3 articles publiés, montrés sur la page d’accueil « Pépites du mois ».' },
    },
    {
      name: 'commissionRate',
      label: 'Commission Footoovine (%)',
      type: 'number',
      required: true,
      defaultValue: 30,
      min: 0,
      max: 100,
      admin: { description: 'Part prélevée sur le prix de l’article. Le vendeur reçoit le reste.' },
    },
    {
      // No longer used: delivery is negotiated off the site. Column kept so no migration drops it.
      name: 'deliveryFeeFcfa',
      label: 'Frais de livraison (FCFA)',
      type: 'number',
      required: true,
      defaultValue: 1000,
      admin: { hidden: true },
    },
  ],
}
