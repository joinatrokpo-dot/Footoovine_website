import type { Access, FieldAccess, PayloadRequest } from 'payload'

export const ADMIN_PERMISSIONS = [
  { label: 'Articles', value: 'articles' },
  { label: 'Commandes', value: 'commandes' },
  { label: 'Réclamations', value: 'reclamations' },
  { label: 'Reversements', value: 'reversements' },
  { label: 'Catégories', value: 'categories' },
  { label: 'Réglages', value: 'reglages' },
  { label: 'Comptes', value: 'comptes' },
] as const

export type AdminPermission = (typeof ADMIN_PERMISSIONS)[number]['value']

type MaybeUser = { roles?: string[] | null; adminPermissions?: string[] | null } | null | undefined

export const userIsAdmin = (user: MaybeUser): boolean => Boolean(user?.roles?.includes('admin'))

export const userHasPermission = (user: MaybeUser, permission: AdminPermission): boolean =>
  userIsAdmin(user) && Boolean(user?.adminPermissions?.includes(permission))

export const isAdmin = ({ req }: { req: PayloadRequest }): boolean => userIsAdmin(req.user)

export const isAdminField: FieldAccess = ({ req }) => userIsAdmin(req.user)

export const hasPermission =
  (permission: AdminPermission): Access =>
  ({ req }) =>
    userHasPermission(req.user, permission)
