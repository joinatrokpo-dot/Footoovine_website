'use client'

import { SellerSpace } from '@/components/sections/seller/SellerSpace'
import { useFootoovine } from '@/context/FootoovineContext'

export default function VendeurPage() {
  const {
    submissions,
    commissionRate,
    sellerSubmitArticle,
    sellerMarkDeliverySent,
  } = useFootoovine()

  return (
    <SellerSpace
      submissions={submissions}
      commissionRate={commissionRate}
      onSubmitArticle={sellerSubmitArticle}
      onMarkDeliverySent={sellerMarkDeliverySent}
    />
  )
}
