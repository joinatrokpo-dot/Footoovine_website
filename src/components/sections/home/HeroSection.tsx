'use client'

import { ArrowRight, CheckCircle2, ShieldCheck, Truck } from 'lucide-react'
import Link from 'next/link'

interface HeroSectionProps {
  commissionRate: number
  articleCount: number
  onBrowseCatalog: () => void
}

export function HeroSection({
  commissionRate,
  articleCount,
  onBrowseCatalog,
}: HeroSectionProps) {
  const sellerShare = Math.max(0, 100 - commissionRate)

  return (
    <section className="mx-auto max-w-7xl px-4 pt-8 pb-6 sm:px-6 lg:px-8">
      <div className="relative overflow-hidden rounded-[32px] border border-[#EDE9FE] bg-white p-6 shadow-[0_18px_50px_-24px_rgba(46,16,101,0.14)] sm:p-10 lg:p-12 animate-ftv-enter">
        {/* Cercles décoratifs opaques (20 % violet / 10 % rose) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-20 h-72 w-72 rounded-full bg-violet-50"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-10 right-14 h-28 w-28 rounded-full bg-rose-200 animate-ftv-float"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-36 right-4 h-14 w-14 rounded-full bg-rose-400"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-rose-100"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-10 -left-10 h-32 w-32 rounded-full bg-rose-200"
        />

        <div className="relative z-10 grid items-center gap-10 lg:grid-cols-12">
          {/* Colonne gauche : présentation & actions */}
          <div className="lg:col-span-7">
            <h1 className="text-3xl font-extrabold tracking-tight text-[#2E1065] sm:text-4xl lg:text-[2.75rem] lg:leading-[1.12]">
              Donnez une seconde vie aux articles que vous n’utilisez plus.
            </h1>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#6B6880]">
              Achetez des vêtements, chaussures et accessoires à prix doux ou proposez vos propres
              pièces depuis un seul compte. Chaque annonce est vérifiée par l’équipe Footoovine
              avant mise en ligne.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={onBrowseCatalog}
                className="inline-flex items-center gap-2 rounded-2xl bg-[#7C3AED] px-6 py-3.5 text-sm font-bold text-white shadow-md shadow-[#7C3AED]/20 transition hover:bg-[#6D28D9] cursor-pointer"
              >
                <span>Explorer le catalogue ({articleCount})</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <Link
                href="/vendeur"
                className="inline-flex items-center gap-2 rounded-2xl border border-violet-200 bg-blanc px-6 py-3.5 text-sm font-bold text-violet-600 transition hover:border-violet-500 hover:bg-violet-50"
              >
                <span>Proposer un article</span>
              </Link>
            </div>

            {/* Trois points de fonctionnement */}
            <div className="mt-8 grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-ligne bg-blanc p-3.5">
                <CheckCircle2 className="h-4 w-4 text-[#7C3AED]" />
                <p className="mt-2 text-xs font-bold text-[#2E1065]">Photos réelles vérifiées</p>
                <p className="mt-0.5 text-xs text-[#6B6880]">
                  Aucune retouche, validation manuelle avant publication.
                </p>
              </div>
              <div className="rounded-2xl border border-ligne bg-blanc p-3.5">
                <Truck className="h-4 w-4 text-[#7C3AED]" />
                <p className="mt-2 text-xs font-bold text-[#2E1065]">Livraison coordonnée</p>
                <p className="mt-0.5 text-xs text-[#6B6880]">
                  Frais séparés, sans code OTP obligatoire à la réception.
                </p>
              </div>
              <div className="rounded-2xl border border-ligne bg-blanc p-3.5">
                <ShieldCheck className="h-4 w-4 text-rose-700" />
                <p className="mt-2 text-xs font-bold text-[#2E1065]">Retour acheteur 48 h</p>
                <p className="mt-0.5 text-xs text-[#6B6880]">
                  Reversement vendeur déclenché après confirmation.
                </p>
              </div>
            </div>
          </div>

          {/* Colonne droite : carte style application bancaire */}
          <div className="lg:col-span-5 animate-ftv-enter-delay-1">
            <div className="relative overflow-hidden rounded-[28px] bg-[#7C3AED] p-6 text-white shadow-[0_24px_48px_-18px_rgba(124,58,237,0.45)] sm:p-7">
              {/* Cercles décoratifs opaques */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-12 -right-12 h-44 w-44 rounded-full bg-violet-400"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-6 right-8 h-20 w-20 rounded-full bg-rose-400"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-10 -left-10 h-36 w-36 rounded-full bg-rose-400"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute right-8 bottom-8 h-12 w-12 rounded-full bg-rose-200"
              />

              <div className="relative z-10">
                <p className="text-sm font-medium text-white">
                  Répartition transparente sur chaque vente
                </p>
                <div className="mt-1 flex items-baseline gap-3 tabular-nums">
                  <span className="text-4xl font-extrabold tracking-tight">{sellerShare} %</span>
                  <span className="text-sm font-semibold text-rose-100">
                    reversés au vendeur
                  </span>
                </div>

                <div className="mt-6 rounded-2xl bg-violet-700 p-4">
                  <div className="flex items-center justify-between text-xs text-white/85">
                    <span>Exemple pour un article à 5 000 FCFA</span>
                    <span className="font-bold text-white tabular-nums">{commissionRate} % frais</span>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-3 border-t border-white/15 pt-3 tabular-nums">
                    <div>
                      <p className="text-[11px] text-white/75">Part vendeur ({sellerShare} %)</p>
                      <p className="mt-0.5 text-base font-extrabold">
                        {new Intl.NumberFormat('fr-FR').format(Math.round((5000 * sellerShare) / 100))}{' '}
                        FCFA
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-white/75">Commission ({commissionRate} %)</p>
                      <p className="mt-0.5 text-base font-extrabold">
                        {new Intl.NumberFormat('fr-FR').format(Math.round((5000 * commissionRate) / 100))}{' '}
                        FCFA
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between gap-2 text-xs text-white/90">
                  <span>Acheteur & Vendeur réunis</span>
                  <Link
                    href="/vendeur"
                    className="rounded-full bg-white px-3.5 py-1.5 font-bold text-[#6D28D9] transition hover:bg-[#F3EEFF]"
                  >
                    Voir mes revenus
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
