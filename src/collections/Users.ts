import type { CollectionConfig } from 'payload'

import {
  ADMIN_PERMISSIONS,
  canManageAccountsField,
  userHasPermission,
  userIsAdmin,
} from '@/access/isAdmin'
import { notifyAdminGranted } from '@/hooks/notifyAdminGranted'
import { notifyLogin } from '@/hooks/notifyLogin'
import { recordLogin } from '@/hooks/recordLogin'
import { welcomeEmail } from '@/hooks/welcomeEmail'
import { resetEmailHTML, resetSubject } from '@/lib/email/resetPassword'
import { isBirthDateOfAdult } from '@/lib/birthDate'

// One account per person: the same user buys and sells. Admins are users with the 'admin' role.
export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: 'Utilisateur', plural: 'Utilisateurs' },
  auth: {
    forgotPassword: { generateEmailSubject: resetSubject, generateEmailHTML: resetEmailHTML },
  },
  admin: {
    useAsTitle: 'email',
    defaultColumns: ['email', 'firstName', 'lastName', 'roles'],
  },
  access: {
    // /cms edits the database directly, past the checks of the site's /admin: main admin only.
    admin: ({ req }) => userHasPermission(req.user, 'comptes'),
    create: () => true,
    read: ({ req: { user } }) => {
      if (!user) return false
      if (userHasPermission(user, 'comptes')) return true
      return { id: { equals: user.id } }
    },
    update: ({ req: { user } }) => {
      if (!user) return false
      if (userHasPermission(user, 'comptes')) return true
      return { id: { equals: user.id } }
    },
    delete: ({ req: { user } }) => userHasPermission(user, 'comptes'),
  },
  hooks: {
    afterLogin: [notifyLogin, welcomeEmail, recordLogin],
    afterChange: [notifyAdminGranted],
    beforeChange: [
      // The first account ever created (via /cms) becomes a full admin, otherwise nobody could manage the site.
      async ({ data, operation, req }) => {
        if (operation !== 'create') return data
        const { totalDocs } = await req.payload.count({
          collection: 'users',
          overrideAccess: true,
          req,
        })
        if (totalDocs === 0) {
          data.roles = ['membre', 'admin']
          data.adminPermissions = ADMIN_PERMISSIONS.map((p) => p.value)
          req.context.firstAccount = true
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'firstName', label: 'Prénom', type: 'text' },
    { name: 'lastName', label: 'Nom', type: 'text' },
    // Plain YYYY-MM-DD text: a calendar day, never shifted by time zones.
    {
      name: 'birthDate',
      label: 'Date de naissance (AAAA-MM-JJ)',
      type: 'text',
      // Also checked here so the REST API cannot store a minor's or a made-up date.
      validate: (value: unknown) => !value || isBirthDateOfAdult(value) || 'Date de naissance invalide (18 ans minimum).',
    },
    { name: 'phone', label: 'Téléphone', type: 'text' },
    { name: 'city', label: 'Ville', type: 'text' },
    { name: 'address', label: 'Adresse', type: 'text' },
    {
      // Where the seller is paid. Changed only through updatePayoutDetails, which re-checks the password.
      name: 'payoutMobileMoney',
      label: 'Numéro Mobile Money (reversements)',
      type: 'text',
      access: {
        read: ({ req: { user }, doc }) =>
          Boolean(user && (user.id === doc?.id || userHasPermission(user, 'reversements'))),
        create: () => false,
        update: () => false,
      },
    },
    {
      // Checked by an 'articles' admin before the seller's articles can be published.
      // Both fields change only through lib/identity.ts, never directly over the API.
      type: 'collapsible',
      label: "Photo d'identité (vendeur(se))",
      fields: [
        {
          name: 'identityStatus',
          label: 'Statut',
          type: 'select',
          defaultValue: 'à fournir',
          index: true,
          options: [
            { label: 'À fournir', value: 'à fournir' },
            { label: 'À vérifier', value: 'à vérifier' },
            { label: 'Vérifiée', value: 'vérifiée' },
            { label: 'Refusée', value: 'refusée' },
          ],
          access: { create: () => false, update: () => false },
          admin: { readOnly: true },
        },
        {
          name: 'identityDocument',
          label: "Photo du visage",
          type: 'upload',
          relationTo: 'media',
          access: {
            read: ({ req: { user }, doc }) =>
              Boolean(user && (user.id === doc?.id || userHasPermission(user, 'articles'))),
            create: () => false,
            update: () => false,
          },
          admin: { readOnly: true },
        },
      ],
    },
    {
      // Signed on the site before the first article (lib/sellerAgreement.ts). Written only by the server.
      name: 'sellerAgreement',
      label: 'Engagement vendeur',
      type: 'group',
      access: {
        read: ({ req: { user }, doc }) =>
          Boolean(user && (user.id === doc?.id || userHasPermission(user, 'articles'))),
        create: () => false,
        update: () => false,
      },
      admin: { readOnly: true },
      fields: [
        { name: 'version', label: 'Version signée', type: 'text' },
        { name: 'signedAt', label: 'Signé le', type: 'date', admin: { date: { pickerAppearance: 'dayAndTime' } } },
        { name: 'signedName', label: 'Nom tapé à la signature', type: 'text' },
        { name: 'signedIp', label: 'Adresse IP', type: 'text' },
      ],
    },
    {
      name: 'sellerLabel',
      label: 'Pseudonyme vendeur (public)',
      type: 'text',
      admin: { description: 'Affiché sur les annonces, ex. « Vendeur(se) Cotonou-01 ».' },
    },
    {
      name: 'roles',
      label: 'Rôles',
      type: 'select',
      hasMany: true,
      required: true,
      defaultValue: ['membre'],
      saveToJWT: true,
      options: [
        { label: 'Membre', value: 'membre' },
        { label: 'Administrateur', value: 'admin' },
      ],
      access: { create: canManageAccountsField, update: canManageAccountsField },
    },
    {
      name: 'adminPermissions',
      label: 'Permissions admin',
      type: 'select',
      hasMany: true,
      saveToJWT: true,
      options: [...ADMIN_PERMISSIONS],
      admin: { condition: (data) => Boolean(data?.roles?.includes('admin')) },
      access: { create: canManageAccountsField, update: canManageAccountsField },
    },
  ],
}
