'use client'

import {
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
} from 'lucide-react'
import Link from 'next/link'

import { useFootoovine } from '@/context/FootoovineContext'

export function WelcomeView() {
  const { articles, commissionRate } = useFootoovine()
  const sellerShare = Math.max(0, 100 - commissionRate)

  return (
    <section className="relative overflow-hidden py-10 sm:py-16">
      {/* Bulles décoratives violettes et roses bien visibles en arrière-plan */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-[#F3EEFF]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-16 right-8 h-44 w-44 rounded-full bg-[#F472B6]/35 animate-ftv-float"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-6 right-44 h-20 w-20 rounded-full bg-[#EC4899]/30"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-6 left-12 h-32 w-32 rounded-full bg-[#FBCFE8]/85"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-20 right-1/4 h-64 w-64 rounded-full bg-[#9461F5]/15"
      />

      <div className="relative z-10 mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        {/* En-tête de bienvenue */}
        <div className="text-center animate-ftv-enter">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#FBCFE8] bg-[#FDF2F8] px-4 py-1.5 text-xs font-bold text-[#6D28D9]">
            <Sparkles className="h-3.5 w-3.5 text-[#EC4899]" />
            <span>Vide-grenier virtuel, local et convivial</span>
          </div>

          <h1 className="mx-auto mt-5 max-w-2xl text-3xl font-extrabold tracking-tight text-[#2E1065] sm:text-5xl sm:leading-[1.12]">
            Bienvenue sur Footoovine. Que souhaitez-vous faire ?
          </h1>

          <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-[#6B6880]">
            Un seul compte vous permet à la fois de dénicher de bonnes affaires et de vendre vos
            articles. Choisissez votre espace pour commencer.
          </p>
        </div>

        {/* Deux grandes cartes de choix : Acheter ou Vendre */}
        <div className="mt-10 grid gap-6 md:grid-cols-2 animate-ftv-enter-delay-1">
          {/* Option 1 : Je veux acheter */}
          <Link
            href="/acheter"
            className="group relative flex flex-col justify-between overflow-hidden rounded-[32px] border border-[#EDE9FE] bg-white p-7 shadow-[0_20px_50px_-24px_rgba(46,16,101,0.18)] transition hover:-translate-y-1 hover:border-[#7C3AED] hover:shadow-[0_26px_60px_-22px_rgba(124,58,237,0.28)] sm:p-9"
          >
            {/* Cercles décoratifs prononcés */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-12 -right-12 h-44 w-44 rounded-full bg-[#F3EEFF] transition duration-500 group-hover:scale-110"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-14 right-6 h-16 w-16 rounded-full bg-[#F472B6]/45"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-10 -left-10 h-28 w-28 rounded-full bg-[#FBCFE8]/75"
            />

            <div className="relative z-10">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#7C3AED] text-white shadow-md shadow-[#7C3AED]/25">
                <ShoppingBag className="h-6 w-6" />
              </div>

              <span className="mt-6 inline-block rounded-full bg-[#F3EEFF] px-3 py-1 text-xs font-bold text-[#6D28D9]">
                Espace Acheteur
              </span>

              <h2 className="mt-3 text-2xl font-extrabold text-[#2E1065]">
                Je veux acheter
              </h2>

              <p className="mt-2.5 text-sm leading-relaxed text-[#6B6880]">
                Parcourez le catalogue ({articles.length} articles disponibles), filtrez par
                catégorie, état ou taille, et suivez votre livraison avec la protection retour 48 h.
              </p>

              <ul className="mt-5 space-y-2 text-xs font-medium text-[#2E1065]">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#7C3AED]" />
                  <span>Photos réelles vérifiées par l’équipe Footoovine</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#EC4899]" />
                  <span>Livraison coordonnée au Bénin, sans OTP obligatoire</span>
                </li>
              </ul>
            </div>

            <div className="relative z-10 mt-8">
              <span className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#7C3AED] px-6 py-3.5 text-sm font-bold text-white shadow-md shadow-[#7C3AED]/20 transition group-hover:bg-[#6D28D9]">
                <span>Découvrir le catalogue</span>
                <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
              </span>
            </div>
          </Link>

          {/* Option 2 : Je veux vendre */}
          <Link
            href="/vendeur"
            className="group relative flex flex-col justify-between overflow-hidden rounded-[32px] bg-[#7C3AED] p-7 text-white shadow-[0_24px_54px_-20px_rgba(124,58,237,0.48)] transition hover:-translate-y-1 hover:bg-[#6D28D9] sm:p-9"
          >
            {/* Cercles décoratifs roses et violets bien visibles */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-14 -right-14 h-52 w-52 rounded-full bg-[#9461F5]/75 transition duration-500 group-hover:scale-110"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-12 right-12 h-24 w-24 rounded-full bg-[#EC4899]/60"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-10 -left-10 h-36 w-36 rounded-full bg-[#F472B6]/55"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute right-10 bottom-16 h-12 w-12 rounded-full bg-[#FBCFE8]/50"
            />

            <div className="relative z-10">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-[#7C3AED] shadow-md">
                <Store className="h-6 w-6" />
              </div>

              <span className="mt-6 inline-block rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-[#FBCFE8]">
                Espace Vendeur
              </span>

              <h2 className="mt-3 text-2xl font-extrabold text-white">Je veux vendre</h2>

              <p className="mt-2.5 text-sm leading-relaxed text-white/85">
                Proposez vos vêtements, chaussures, accessoires ou soins neufs. Suivez la validation
                de vos annonces et encaissez {sellerShare} % du prix de vente.
              </p>

              <ul className="mt-5 space-y-2 text-xs font-medium text-white/95">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#FBCFE8]" />
                  <span>{sellerShare} % pour vous · {commissionRate} % de commission Footoovine</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#FBCFE8]" />
                  <span>Politique de vente claire et suivi des versements</span>
                </li>
              </ul>
            </div>

            <div className="relative z-10 mt-8">
              <span className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-white px-6 py-3.5 text-sm font-bold text-[#6D28D9] shadow-sm transition group-hover:bg-[#F3EEFF]">
                <span>Accéder à l’espace vendeur</span>
                <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
              </span>
            </div>
          </Link>
        </div>

        {/* Accès discret vers l'administration */}
        <div className="mt-8 flex justify-center animate-ftv-enter-delay-2">
          <Link
            href="/admin"
            className="inline-flex items-center gap-2 rounded-full border border-[#EDE9FE] bg-white/90 px-4 py-2 text-xs font-semibold text-[#6B6880] transition hover:border-[#7C3AED] hover:text-[#6D28D9]"
          >
            <ShieldCheck className="h-4 w-4 text-[#7C3AED]" />
            <span>Vous êtes membre de l’équipe ? Accéder à l’espace Admin</span>
          </Link>
        </div>
      </div>
    </section>
  )
}
