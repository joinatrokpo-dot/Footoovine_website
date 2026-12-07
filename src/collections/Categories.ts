import type { CollectionConfig } from 'payload'

import { hasPermission } from '@/access/isAdmin'

export const slugify = (name: string) =>
  name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

// Editable by the team (CDC §4): the list of categories is not hard-coded.
export const Categories: CollectionConfig = {
  slug: 'categories',
  labels: { singular: 'Catégorie', plural: 'Catégories' },
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'hasSize', 'order'] },
  defaultSort: 'order',
  access: {
    read: () => true,
    create: hasPermission('categories'),
    update: hasPermission('categories'),
    delete: hasPermission('categories'),
  },
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (data?.name) data.slug = slugify(data.name)
        return data
      },
    ],
  },
  fields: [
    { name: 'name', label: 'Nom', type: 'text', required: true, unique: true },
    { name: 'slug', type: 'text', unique: true, index: true, admin: { readOnly: true } },
    {
      name: 'hasSize',
      label: 'Les articles ont une taille',
      type: 'checkbox',
      defaultValue: false,
    },
    { name: 'order', label: "Ordre d'affichage", type: 'number', defaultValue: 100 },
  ],
}
