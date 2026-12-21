import type { Access, CollectionConfig } from 'payload'

import { userHasPermission } from '@/access/isAdmin'

// One signed PDF per signature, never changed nor deleted: the proof of what each seller signed, version by version.
// Seen by the seller herself and by the 'articles' admins; written only by lib/sellerAgreement.ts.
const read: Access = ({ req: { user } }) => {
  if (!user) return false
  if (userHasPermission(user, 'articles')) return true
  return { owner: { equals: user.id } }
}

export const Contracts: CollectionConfig = {
  slug: 'contracts',
  labels: { singular: 'Contrat signé', plural: 'Contrats signés' },
  admin: { useAsTitle: 'filename', defaultColumns: ['filename', 'owner', 'version', 'signedAt'] },
  upload: {
    staticDir: process.env.CONTRACTS_DIR || 'contracts',
    mimeTypes: ['application/pdf'],
  },
  access: {
    read,
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  fields: [
    // Not required: if the account is deleted, the signed PDF (name, date, IP inside) stays as proof.
    { name: 'owner', label: 'Vendeur', type: 'relationship', relationTo: 'users', index: true },
    { name: 'version', label: 'Version du texte', type: 'text', required: true },
    { name: 'signedAt', label: 'Signé le', type: 'date', required: true, admin: { date: { pickerAppearance: 'dayAndTime' } } },
    { name: 'signedName', label: 'Nom tapé', type: 'text', required: true },
    { name: 'signedIp', label: 'Adresse IP', type: 'text' },
  ],
}
