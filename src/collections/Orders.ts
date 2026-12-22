import type { Access, CollectionConfig, FieldAccess, Where } from 'payload'

import { hasPermission, userHasPermission } from '@/access/isAdmin'

const read: Access = ({ req: { user } }): boolean | Where => {
  if (userHasPermission(user, 'commandes')) return true
  if (!user) return false
  return { or: [{ buyer: { equals: user.id } }, { seller: { equals: user.id } }] }
}

const idOf = (v: unknown) => (v && typeof v === 'object' && 'id' in v ? v.id : v)

// The buyer's phone and address go to the team and the buyer only, never to the seller.
const buyerOrTeam: FieldAccess = ({ req: { user }, doc }) =>
  !user || userHasPermission(user, 'commandes') || idOf(doc?.buyer) === user.id

const fcfa = (name: string, label: string) => ({ name, label, type: 'number' as const, required: true })

export const Orders: CollectionConfig = {
  slug: 'orders',
  labels: { singular: 'Commande', plural: 'Commandes' },
  admin: { useAsTitle: 'number', defaultColumns: ['number', 'buyer', 'seller', 'priceFcfa', 'status', 'payoutStatus'] },
  defaultSort: '-createdAt',
  // Orders are only created by placeOrder (trusted server code); the team corrects them via /cms.
  access: {
    read,
    create: hasPermission('commandes'),
    update: hasPermission('commandes'),
    delete: hasPermission('commandes'),
  },
  hooks: {
    afterChange: [
      async ({ doc, operation, req }) => {
        if (operation !== 'create' || doc.number) return doc
        const number = `CMD-${new Date(doc.createdAt).getFullYear()}-${String(doc.id).padStart(3, '0')}`
        await req.payload.db.updateOne({ collection: 'orders', id: doc.id, data: { number }, req })
        return { ...doc, number }
      },
    ],
  },
  fields: [
    { name: 'number', label: 'Numéro', type: 'text', unique: true, admin: { readOnly: true } },
    { name: 'checkoutId', label: 'Panier', type: 'text', required: true, index: true },
    { name: 'buyer', label: 'Client(e)', type: 'relationship', relationTo: 'users', required: true, index: true },
    { name: 'seller', label: 'Vendeur', type: 'relationship', relationTo: 'users', required: true, index: true },
    { name: 'articles', label: 'Articles', type: 'relationship', relationTo: 'articles', hasMany: true, required: true },
    // Amounts are frozen at checkout: a later change of the commission rate never touches past orders.
    fcfa('priceFcfa', 'Prix des articles (FCFA)'),
    // No longer used: delivery is negotiated off the site. Column kept so no migration drops it.
    { ...fcfa('deliveryFeeFcfa', 'Frais de livraison (FCFA)'), admin: { hidden: true } },
    { name: 'commissionRate', label: 'Commission (%)', type: 'number', required: true },
    fcfa('commissionFcfa', 'Commission (FCFA)'),
    fcfa('sellerShareFcfa', 'Part vendeur (FCFA)'),
    {
      name: 'delivery',
      label: 'Livraison',
      type: 'group',
      fields: [
        { name: 'fullName', label: 'Nom complet', type: 'text', required: true },
        { name: 'phone', label: 'Téléphone', type: 'text', required: true, access: { read: buyerOrTeam } },
        { name: 'address', label: 'Adresse', type: 'text', required: true, access: { read: buyerOrTeam } },
        { name: 'notes', label: 'Précisions', type: 'textarea', access: { read: buyerOrTeam } },
      ],
    },
    {
      name: 'status',
      label: 'Statut',
      type: 'select',
      required: true,
      defaultValue: 'Payée',
      options: ['Payée', 'Remise au livreur', 'Livrée', 'Annulée'],
    },
    {
      name: 'paymentStatus',
      label: 'Paiement',
      type: 'select',
      required: true,
      defaultValue: 'retenu',
      options: ['retenu', 'reversé', 'remboursé'],
    },
    { name: 'paymentReference', label: 'Référence de paiement', type: 'text', admin: { readOnly: true } },
    { name: 'deliverySentAt', label: 'Livraison envoyée le', type: 'date' },
    { name: 'firstNoticeAt', label: '1re notification le', type: 'date' },
    { name: 'lastReminderAt', label: 'Dernier rappel le', type: 'date' },
    // Seller who has not handed the parcel over yet: reminder every 24 h, team told once at 48 h (jobs/processReturnTimers).
    { name: 'sellerRemindedAt', label: 'Dernière relance du vendeur', type: 'date' },
    { name: 'teamAlertedAt', label: 'Équipe alertée (envoi en retard) le', type: 'date' },
    {
      name: 'buyerReturnChoice',
      label: "Réponse du/de la client(e)",
      type: 'select',
      options: [
        { label: "Oui, j'ai reçu mon colis, tout est bon.", value: 'ok' },
        { label: "Oui, j'ai reçu mon colis, mais il y a un problème.", value: 'issue' },
        { label: "Non, je n'ai pas reçu mon colis.", value: 'not_received' },
      ],
    },
    {
      name: 'payoutStatus',
      label: 'Reversement',
      type: 'select',
      required: true,
      defaultValue: 'En attente du retour',
      options: ['En attente du retour', 'Reversement déclenché', 'Suspendu (réclamation)', 'Suspendu (non-réception)'],
    },
  ],
}
