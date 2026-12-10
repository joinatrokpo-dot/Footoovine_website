import type { Access, CollectionConfig, Where } from 'payload'

import { userHasPermission } from '@/access/isAdmin'
import { enforceArticleWorkflow, notifyArticleChange } from '@/hooks/articleWorkflow'
import { hidePhotosOfDeletedArticle, syncPhotoVisibility } from '@/hooks/syncPhotoVisibility'
import { ARTICLE_AUDIENCES } from '@/lib/prototype-data'

const publicCatalog: Where = { and: [{ status: { equals: 'Publié' } }, { sold: { equals: false } }] }

const read: Access = ({ req: { user } }) => {
  if (userHasPermission(user, 'articles')) return true
  if (!user) return publicCatalog
  return { or: [publicCatalog, { seller: { equals: user.id } }] }
}

// Sellers edit their own articles until they are published; the team edits everything.
const ownUnpublished: Access = ({ req: { user } }): boolean | Where => {
  if (userHasPermission(user, 'articles')) return true
  if (!user) return false
  return { and: [{ seller: { equals: user.id } }, { status: { not_equals: 'Publié' } }] }
}

const positiveIntegerFcfa = (value: number | null | undefined) =>
  Number.isInteger(value) && (value as number) > 0 ? true : 'Le prix doit être un nombre entier de FCFA supérieur à 0.'

export const Articles: CollectionConfig = {
  slug: 'articles',
  labels: { singular: 'Article', plural: 'Articles' },
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'status', 'reviewStage', 'seller', 'priceFcfa', 'sold'] },
  defaultSort: '-publishedAt',
  access: {
    read,
    create: ({ req: { user } }) => Boolean(user),
    update: ownUnpublished,
    delete: ownUnpublished,
  },
  hooks: {
    beforeChange: [enforceArticleWorkflow],
    afterChange: [notifyArticleChange, syncPhotoVisibility],
    afterDelete: [hidePhotosOfDeletedArticle],
  },
  fields: [
    { name: 'title', label: 'Titre', type: 'text', required: true },
    { name: 'category', label: 'Catégorie', type: 'relationship', relationTo: 'categories', required: true },
    // Required by the seller form for categories with a size (see readListing); optional otherwise.
    { name: 'audience', label: 'Pour qui', type: 'select', options: [...ARTICLE_AUDIENCES], index: true },
    { name: 'priceFcfa', label: 'Prix (FCFA)', type: 'number', required: true, validate: positiveIntegerFcfa },
    {
      name: 'condition',
      label: 'État',
      type: 'select',
      required: true,
      options: ['Neuf', 'Seconde vie'],
    },
    { name: 'size', label: 'Taille', type: 'text' },
    { name: 'description', label: 'Description', type: 'textarea' },
    { name: 'detailsNote', label: 'Note de vérification', type: 'textarea' },
    {
      name: 'photos',
      label: 'Photos',
      type: 'upload',
      relationTo: 'media',
      hasMany: true,
      required: true,
      minRows: 1,
      // Ownership is enforced in enforceArticleWorkflow; claim evidence is never an article photo.
      filterOptions: { usage: { equals: 'article' } },
    },
    {
      // Optional nicer picture for the listing, shown first; the real photos stay as proof and follow it.
      name: 'listingPhoto',
      label: "Photo d'annonce (facultative)",
      type: 'upload',
      relationTo: 'media',
      filterOptions: { usage: { equals: 'article' } },
    },
    {
      name: 'seller',
      label: 'Vendeur',
      type: 'relationship',
      relationTo: 'users',
      index: true,
      admin: { readOnly: true },
    },
    {
      name: 'status',
      label: 'Statut',
      type: 'select',
      required: true,
      index: true,
      defaultValue: 'En attente de validation',
      options: ['En attente de validation', 'Accepté', 'Refusé', 'Publié'],
    },
    {
      name: 'reviewStage',
      label: 'Étape de validation',
      type: 'select',
      required: true,
      defaultValue: 'initiale',
      options: ['initiale', 'finale'],
    },
    { name: 'adminFeedback', label: 'Retour de l’équipe', type: 'textarea' },
    { name: 'sold', label: 'Vendu', type: 'checkbox', defaultValue: false, index: true },
    { name: 'publishedAt', label: 'Publié le', type: 'date' },
  ],
}
