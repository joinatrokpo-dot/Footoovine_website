'use client'

import { AdminSpace } from '@/components/sections/admin/AdminSpace'
import { useFootoovine } from '@/context/FootoovineContext'

export default function AdminPage() {
  const {
    submissions,
    orders,
    commissionRate,
    reports,
    setCommissionRate,
    adminUpdateSubmissionStatus,
    adminResolveOrderPayout,
  } = useFootoovine()

  return (
    <AdminSpace
      submissions={submissions}
      orders={orders}
      commissionRate={commissionRate}
      reports={reports}
      onChangeCommissionRate={setCommissionRate}
      onUpdateSubmissionStatus={adminUpdateSubmissionStatus}
      onResolveOrderPayout={adminResolveOrderPayout}
    />
  )
}
