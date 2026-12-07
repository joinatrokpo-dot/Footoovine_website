import type { GlobalConfig } from 'payload'

import { hasPermission } from '@/access/isAdmin'

// A custom validate replaces Payload's built-in min check, so both rules live here.
const positiveIntegerFcfa = (value: number | null | undefined) => {
  if (value == null) return 'Ce champ est obligatoire.'
  if (!Number.isInteger(value) || value < 0) return 'Le montant doit être un nombre entier de FCFA, positif ou nul.'
  return true
}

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
      name: 'deliveryFeeFcfa',
      label: 'Frais de livraison (FCFA)',
      type: 'number',
      required: true,
      defaultValue: 1000,
      validate: positiveIntegerFcfa,
      admin: { description: 'Payés par l’acheteur, en plus du prix de l’article.' },
    },
  ],
}
