import type { Metadata } from 'next'
import { ArrowLeft, Plus } from 'lucide-react'
import Link from 'next/link'
import { redirect } from 'next/navigation'

import { SalesPolicyContent } from '@/components/sections/seller/SalesPolicyContent'
import { getSession } from '@/lib/payload'
import { getSettings } from '@/lib/settings'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Politique de vente — Footoovine',
  description: 'Règles de vente, validation et reversement pour les vendeur(se)s Footoovine.',
}

export default async function PolitiqueDeVentePage() {
  const { payload, user } = await getSession()
  if (!user) redirect('/connexion?next=/compte/vendeur/politique-de-vente')

  const { commissionRate } = await getSettings(payload)

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/compte/vendeur"
        className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-[#4B4163] transition hover:text-[#4B4163]"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Retour à mon espace vendeur</span>
      </Link>

      <div className="rounded-[32px] border border-[#DCD6E3] bg-[#EEEAF4] p-6 sm:p-10 animate-ftv-enter">
        <SalesPolicyContent commissionRate={commissionRate} />

        <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-[#DCD6E3] pt-6">
          <Link
            href="/compte/vendeur/proposer"
            className="inline-flex h-12 items-center gap-2 rounded-full bg-[#4B4163] px-6 text-sm font-bold text-white shadow-[0_12px_28px_-10px_rgba(75,65,99,0.42)] transition hover:bg-[#4B4163]"
          >
            <Plus className="h-4 w-4" />
            <span>Proposer un article</span>
          </Link>
          <Link
            href="/compte/vendeur"
            className="inline-flex h-12 items-center rounded-full border border-[#4B4163] bg-white px-6 text-sm font-bold text-[#4B4163] transition hover:bg-[#EEEAF4]"
          >
            Voir mes articles
          </Link>
        </div>
      </div>
    </div>
  )
}
