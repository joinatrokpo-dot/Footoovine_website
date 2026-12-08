import { userHasPermission, type AdminPermission } from '@/access/isAdmin'
import { AdminSpace } from '@/components/sections/admin/AdminSpace'
import {
  getAdminFinanceAs,
  getAdminOrdersAs,
  getOpenClaimsAs,
  getPendingSubmissionsAs,
  getSellerReportsAs,
} from '@/lib/data/admin'
import { getCategoriesWith } from '@/lib/data/catalog'
import { getPayloadClient, requireAdmin } from '@/lib/payload'
import { getSettings } from '@/lib/settings'

export const dynamic = 'force-dynamic'

export default async function AdminPage() {
  const user = await requireAdmin()
  const payload = await getPayloadClient()

  const [submissions, orders, claims, reports, finance, categories, settings] = await Promise.all([
    userHasPermission(user, 'articles') ? getPendingSubmissionsAs(payload, user) : Promise.resolve([]),
    userHasPermission(user, 'commandes')
      ? getAdminOrdersAs(payload, user, 'toutes')
      : Promise.resolve([]),
    userHasPermission(user, 'reclamations') ? getOpenClaimsAs(payload, user) : Promise.resolve([]),
    userHasPermission(user, 'articles') ? getSellerReportsAs(payload, user) : Promise.resolve([]),
    userHasPermission(user, 'reversements')
      ? getAdminFinanceAs(payload, user)
      : Promise.resolve(null),
    getCategoriesWith(payload),
    getSettings(payload),
  ])

  return (
    <AdminSpace
      permissions={(user.adminPermissions ?? []) as AdminPermission[]}
      submissions={submissions}
      orders={orders}
      claims={claims}
      reports={reports}
      finance={finance}
      categories={categories}
      commissionRate={settings.commissionRate}
      deliveryFeeFcfa={settings.deliveryFeeFcfa}
    />
  )
}
