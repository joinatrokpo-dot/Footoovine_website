import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'

import { IdentityVerificationBanner } from '@/components/sections/seller/IdentityVerificationBanner'
import { SellerSubmissionForm } from '@/components/sections/seller/SellerSubmissionForm'
import { getCategoriesWith } from '@/lib/data/catalog'
import { getSession } from '@/lib/payload'
import { sellerSteps } from '@/lib/sellerAgreement'
import { getSettings } from '@/lib/settings'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Proposer un article — Footoovine',
  description: 'Mets en vente une pièce de ton dressing en quelques minutes sur Footoovine.',
}

export default async function ProposerArticlePage() {
  const { payload, user } = await getSession()
  if (!user) redirect('/connexion?next=/compte/vendeur/proposer')
  if (!sellerSteps(user).ready) redirect('/compte/vendeur/devenir')

  const [categories, { commissionRate }] = await Promise.all([
    getCategoriesWith(payload),
    getSettings(payload),
  ])

  return (
    <div className="mx-auto max-w-xl px-6 pt-6 pb-8">
      <div className="flex items-center gap-3">
        <Link
          href="/compte/vendeur"
          aria-label="Retour"
          className="press flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#1E1A24]"
        >
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="m15 5-7 7 7 7" />
          </svg>
        </Link>
        <span className="text-sm text-[#6B6573]">Sell.</span>
        <Link href="/compte/vendeur/politique-de-vente" className="ml-auto py-3 text-[13px] text-[#6B6573] underline">
          Politique de vente
        </Link>
      </div>
      <h1 className="mt-4 text-[28px] leading-[34px]">Vends ta pièce</h1>
      <p className="mt-1.5 text-sm leading-5 text-[#6B6573]">Lavée, repassée, pliée. Photos face, dos et côtés.</p>
      <div className="mt-5 space-y-5">
        <IdentityVerificationBanner status={user.identityStatus} />
        <SellerSubmissionForm categories={categories} commissionRate={commissionRate} redirectToOnSuccess="/compte/vendeur" />
      </div>
    </div>
  )
}
