import type { Metadata } from 'next'

import { userHasPermission, type AdminPermission } from '@/access/isAdmin'
import { AdminSpace } from '@/components/sections/admin/AdminSpace'
import {
  getAdminActionsAs,
  getAdminFinanceAs,
  getAdminOrdersAs,
  getOpenClaimsAs,
  getOwnerTrendsAs,
  getPayoutsDueAs,
  getPendingIdentitiesAs,
  getPendingSubmissionsAs,
  getSellerReportsAs,
} from '@/lib/data/admin'
import { getCatalogArticlesWith, getCategoriesWith, getPepitesWith } from '@/lib/data/catalog'
import { getPayloadClient, requireAdmin } from '@/lib/payload'
import { getSellerContractsAs } from '@/lib/sellerAgreement'
import { getSettings } from '@/lib/settings'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Administration — Footoovine',
  description: 'Espace d’administration et de modération Footoovine.',
}

export default async function AdminPage() {
  const user = await requireAdmin()
  const payload = await getPayloadClient()

  const canPick = userHasPermission(user, 'articles')
  const [published, pepites, contracts] = canPick
    ? await Promise.all([
        getCatalogArticlesWith(payload, { sort: 'recents' }),
        getPepitesWith(payload),
        getSellerContractsAs(payload, user),
      ])
    : [[], [], []]
  const [submissions, identities, orders, claims, reports, finance, payoutsDue, trends, categories, settings, actions] =
    await Promise.all([
      userHasPermission(user, 'articles')
        ? getPendingSubmissionsAs(payload, user)
        : Promise.resolve([]),
      userHasPermission(user, 'articles')
        ? getPendingIdentitiesAs(payload, user)
        : Promise.resolve([]),
      userHasPermission(user, 'commandes')
        ? getAdminOrdersAs(payload, user, 'toutes')
        : Promise.resolve([]),
      userHasPermission(user, 'reclamations') ? getOpenClaimsAs(payload, user) : Promise.resolve([]),
      userHasPermission(user, 'articles') ? getSellerReportsAs(payload, user) : Promise.resolve([]),
      userHasPermission(user, 'reversements')
        ? getAdminFinanceAs(payload, user)
        : Promise.resolve(null),
      userHasPermission(user, 'reversements') ? getPayoutsDueAs(payload, user) : Promise.resolve([]),
      userHasPermission(user, 'comptes') ? getOwnerTrendsAs(payload, user) : Promise.resolve(null),
      getCategoriesWith(payload),
      getSettings(payload),
      userHasPermission(user, 'comptes') ? getAdminActionsAs(payload, user) : Promise.resolve([]),
    ])

  return (
    <AdminSpace
      permissions={(user.adminPermissions ?? []) as AdminPermission[]}
      submissions={submissions}
      identities={identities}
      orders={orders}
      claims={claims}
      reports={reports}
      finance={finance}
      payoutsDue={payoutsDue}
      trends={trends}
      categories={categories}
      commissionRate={settings.commissionRate}
      // The chosen ones first, even one older than the newest 200: easy to find and untick.
      publishedArticles={[...pepites, ...published.filter((a) => !pepites.some((p) => p.id === a.id))]}
      pepites={pepites.map((p) => p.id)}
      contracts={contracts}
      actions={actions}
    />
  )
}
