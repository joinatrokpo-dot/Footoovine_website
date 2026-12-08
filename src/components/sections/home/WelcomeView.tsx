import { ArrowRight, ShieldCheck, ShoppingBag, Store } from 'lucide-react'
import Link from 'next/link'

interface WelcomeViewProps {
  articleCount: number
  commissionRate: number
  isAdmin: boolean
}

export function WelcomeView({ articleCount, commissionRate, isAdmin }: WelcomeViewProps) {
  const sellerShare = Math.max(0, 100 - commissionRate)

  return (
    <section className="relative overflow-hidden py-10 sm:py-16">
      {/* Cercles décoratifs opaques (20 % violet / 10 % rose) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-[#F3EEFF]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-16 right-8 h-36 w-36 rounded-full bg-[#FBCFE8] animate-ftv-float"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-6 right-44 h-16 w-16 rounded-full bg-[#F472B6]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-6 left-12 h-28 w-28 rounded-full bg-[#FBCFE8]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-20 right-1/4 h-56 w-56 rounded-full bg-[#F3EEFF]"
      />

      <div className="relative z-10 mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="text-center animate-ftv-enter">
          <p className="ftv-legende text-[#6D28D9]">Tri, vends, fais plaisir</p>
          <h1 className="mx-auto mt-3 max-w-2xl text-3xl font-extrabold tracking-tight text-[#2E1065] sm:text-5xl sm:leading-[1.12]">
            Bienvenue sur Footoovine
          </h1>
          <p className="mx-auto mt-3 max-w-md text-base text-[#6B6880]">
            Que souhaites-tu faire aujourd’hui ?
          </p>
        </div>

        {/* Deux grandes cartes : Acheter (bouton principal violet) ou Vendre (ambiance Nuit) */}
        <div className="mt-10 grid gap-6 md:grid-cols-2 animate-ftv-enter-delay-1">
          <Link
            href="/catalogue"
            className="group relative flex flex-col justify-between overflow-hidden rounded-[32px] border border-[#E9E2F7] bg-white p-7 shadow-[0_12px_32px_-16px_rgba(46,16,101,0.14)] transition hover:-translate-y-1 hover:border-[#7C3AED] sm:p-9"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-12 -right-12 h-44 w-44 rounded-full bg-[#F3EEFF] transition duration-500 group-hover:scale-110"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-14 right-6 h-16 w-16 rounded-full bg-[#FBCFE8]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-10 -left-10 h-28 w-28 rounded-full bg-[#FCE7F3]"
            />

            <div className="relative z-10">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#7C3AED] text-white shadow-[0_12px_28px_-10px_rgba(124,58,237,0.42)]">
                <ShoppingBag className="h-6 w-6" />
              </div>

              <h2 className="mt-6 text-2xl font-extrabold text-[#2E1065]">Je veux acheter</h2>

              <p className="mt-2 text-sm text-[#6B6880]">
                {articleCount} {articleCount > 1 ? 'articles vérifiés' : 'article vérifié'} près de
                chez toi
              </p>
            </div>

            <div className="relative z-10 mt-8">
              <span className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#7C3AED] px-6 text-[15px] font-bold text-white shadow-[0_12px_28px_-10px_rgba(124,58,237,0.42)] transition group-hover:bg-[#6D28D9]">
                <span>Voir le catalogue</span>
                <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
              </span>
            </div>
          </Link>

          <Link
            href="/compte/vendeur"
            className="group relative flex flex-col justify-between overflow-hidden rounded-[32px] bg-[#2E1065] p-7 text-white shadow-[0_24px_54px_-20px_rgba(46,16,101,0.45)] transition hover:-translate-y-1 sm:p-9"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-14 -right-14 h-52 w-52 rounded-full bg-[#7C3AED] transition duration-500 group-hover:scale-110"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-12 right-12 h-24 w-24 rounded-full bg-[#9461F5]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-10 -left-10 h-36 w-36 rounded-full bg-[#F472B6]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute right-10 bottom-16 h-12 w-12 rounded-full bg-[#FBCFE8]"
            />

            <div className="relative z-10">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-[#7C3AED] shadow-md">
                <Store className="h-6 w-6" />
              </div>

              <h2 className="mt-6 text-2xl font-extrabold text-white">Je veux vendre</h2>

              <p className="mt-2 text-sm text-[#EDE9FE]">
                {sellerShare} % reversés sur chaque vente · un seul compte
              </p>
            </div>

            <div className="relative z-10 mt-8">
              <span className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-white px-6 text-[15px] font-bold text-[#6D28D9] shadow-sm transition group-hover:bg-[#F3EEFF]">
                <span>Vide ton dressing</span>
                <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
              </span>
            </div>
          </Link>
        </div>

        {isAdmin && (
          <div className="mt-8 flex justify-center animate-ftv-enter-delay-2">
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 rounded-full border border-[#E9E2F7] bg-white px-4 py-2 text-xs font-semibold text-[#6B6880] transition hover:border-[#7C3AED] hover:text-[#6D28D9]"
            >
              <ShieldCheck className="h-4 w-4 text-[#7C3AED]" />
              <span>Espace Admin</span>
            </Link>
          </div>
        )}
      </div>
    </section>
  )
}
