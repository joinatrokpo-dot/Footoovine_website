import type { Access, CollectionConfig, Where } from 'payload'

import { userHasPermission } from '@/access/isAdmin'

const read: Access = ({ req: { user } }): boolean | Where => {
  if (userHasPermission(user, 'reversements')) return true
  return user ? { seller: { equals: user.id } } : false
}

// One payout per order, enforced by the unique index on `order`: a seller is never paid twice.
// The team sends the money by hand: releasePayout creates the row (money owed), markPayoutPaidAs fills paidAt once.
export const Payouts: CollectionConfig = {
  slug: 'payouts',
  labels: { singular: 'Reversement', plural: 'Reversements' },
  admin: { defaultColumns: ['order', 'seller', 'amountFcfa', 'trigger', 'createdAt'] },
  defaultSort: '-createdAt',
  access: { read, create: () => false, update: () => false, delete: () => false },
  fields: [
    { name: 'order', label: 'Commande', type: 'relationship', relationTo: 'orders', required: true, unique: true },
    { name: 'seller', label: 'Vendeur', type: 'relationship', relationTo: 'users', required: true, index: true },
    { name: 'amountFcfa', label: 'Montant (FCFA)', type: 'number', required: true },
    { name: 'reference', label: 'Référence du transfert', type: 'text' },
    { name: 'paidAt', label: 'Argent envoyé le', type: 'date', index: true },
    { name: 'paidBy', label: 'Envoyé par', type: 'relationship', relationTo: 'users' },
    {
      name: 'trigger',
      label: 'Déclenché par',
      type: 'select',
      required: true,
      options: [
        { label: "Confirmation du/de la client(e)", value: 'acheteur' },
        { label: 'Délai de 48 h écoulé', value: 'automatique' },
        { label: "Décision de l'équipe", value: 'admin' },
      ],
    },
  ],
}
