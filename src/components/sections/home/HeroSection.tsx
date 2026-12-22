'use client'

import { ArrowRight, CheckCircle2, ShieldCheck, Truck } from 'lucide-react'
import Link from 'next/link'

import { useFootoovine } from '@/context/FootoovineContext'
import { formatFcfa } from '@/lib/prototype-data'

interface HeroSectionProps {
  commissionRate: number
  articleCount: number
}

export function HeroSection({ commissionRate, articleCount }: HeroSectionProps) {
  const { user } = useFootoovine()
  const sellerShare = Math.max(0, 100 - commissionRate)

  return (
    <section className="mx-auto max-w-7xl px-4 pt-6 pb-2 sm:px-6 lg:px-8">
      <div className="grid gap-5 lg:grid-cols-12 animate-ftv-enter">
        {/* Bandeau principal d'accueil catalogue (Charte p. 10) */}
        <div className="relative overflow-hidden rounded-[24px] border border-[#DCD6E3] bg-white p-6 shadow-[0_12px_32px_-16px_rgba(30,26,36,0.14)] sm:p-8 lg:col-span-7">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-14 -right-14 h-44 w-44 rounded-full bg-[#EEEAF4]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-10 bottom-4 h-14 w-14 rounded-full bg-[#F2C4D2]"
          />

          <div className="relative z-10">
            <p className="text-sm font-semibold text-[#6B6573]">
              {user?.firstName ? `Bonjour ${user.firstName}` : 'Vide-dressing du Bénin'}
            </p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[#1E1A24] sm:text-4xl">
              Ta prochaine pépite t’attend.
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#6B6573]">
              {articleCount} {articleCount > 1 ? 'articles vérifiés' : 'article vérifié'} par
              l’équipe Footoovine avant mise en ligne. Livraison coordonnée sans code OTP
              obligatoire.
            </p>

            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-[#DCD6E3] bg-[#F4F1F6] p-3">
                <CheckCircle2 className="h-4 w-4 text-[#4B4163]" />
                <p className="mt-1.5 text-xs font-bold text-[#1E1A24]">Photos réelles</p>
                <p className="mt-0.5 text-[11px] text-[#6B6573]">Contrôle manuel sans retouche.</p>
              </div>
              <div className="rounded-2xl border border-[#DCD6E3] bg-[#F4F1F6] p-3">
                <Truck className="h-4 w-4 text-[#4B4163]" />
                <p className="mt-1.5 text-xs font-bold text-[#1E1A24]">Livraison locale</p>
                <p className="mt-0.5 text-[11px] text-[#6B6573]">Un proche peut réceptionner.</p>
              </div>
              <div className="rounded-2xl border border-[#DCD6E3] bg-[#F4F1F6] p-3">
                <ShieldCheck className="h-4 w-4 text-[#9A4864]" />
                <p className="mt-1.5 text-xs font-bold text-[#1E1A24]">Délai retour 48 h</p>
                <p className="mt-0.5 text-[11px] text-[#6B6573]">Paiement protégé au Bénin.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Carte d'action « Vide ton dressing » (Charte p. 10) */}
        <div className="relative flex flex-col justify-between overflow-hidden rounded-[24px] bg-[#4B4163] p-6 text-white shadow-[0_12px_28px_-10px_rgba(75,65,99,0.42)] sm:p-7 lg:col-span-5">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-12 -right-12 h-44 w-44 rounded-full bg-[#BDB3D6]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-10 right-6 h-20 w-20 rounded-full bg-[#D98FA6]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-10 -left-10 h-32 w-32 rounded-full bg-[#3A3150]"
          />

          <div className="relative z-10">
            <p className="ftv-legende text-[#EEEAF4]">Vide ton dressing</p>
            <h2 className="mt-2 text-2xl font-extrabold leading-tight text-white">
              Vends tes pièces en 2 minutes
            </h2>
            <p className="mt-2 text-sm text-[#EEEAF4]">
              Tu encaisses <strong className="text-white">{sellerShare} %</strong> du prix (ex.{' '}
              {formatFcfa(Math.round((5000 * sellerShare) / 100))} sur 5 000 FCFA).
            </p>
          </div>

          <div className="relative z-10 mt-6">
            <Link
              href="/compte/vendeur"
              className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-[15px] font-bold text-[#4B4163] transition hover:bg-[#EEEAF4]"
            >
              <span>Publier un article</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
