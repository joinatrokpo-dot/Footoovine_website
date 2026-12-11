'use client'

import { ArrowRight } from 'lucide-react'
import Link from 'next/link'

import {
  FacebookLogo,
  InstagramLogo,
  SnapchatLogo,
  TikTokLogo,
  WhatsAppLogo,
} from '@/components/layout/SocialLogos'
import { useFootoovine } from '@/context/FootoovineContext'
import { SOCIAL_URLS } from '@/lib/socials'

const SOCIALS = [
  {
    name: 'Instagram',
    href: SOCIAL_URLS.instagram,
    external: true,
    Logo: InstagramLogo,
  },
  {
    name: 'Snapchat',
    href: SOCIAL_URLS.snapchat,
    external: true,
    Logo: SnapchatLogo,
  },
  {
    name: 'WhatsApp',
    href: '/contact',
    external: false,
    Logo: WhatsAppLogo,
  },
  {
    name: 'TikTok',
    href: SOCIAL_URLS.tiktok,
    external: true,
    Logo: TikTokLogo,
  },
  {
    name: 'Facebook',
    href: SOCIAL_URLS.facebook,
    external: true,
    Logo: FacebookLogo,
  },
]

const DISCOVER_LINKS = [
  { href: '/catalogue', label: 'Catalogue' },
  { href: '/comment-ca-marche', label: 'Comment ça marche' },
  { href: '/notre-histoire', label: 'Notre histoire' },
]

const HELP_LINKS = [
  { href: '/compte/vendeur/proposer', label: 'Vends ta pièce' },
  { href: '/politique-de-vente', label: 'Politique de vente' },
  { href: '/contact', label: 'Contact' },
]

export function SiteFooter() {
  const { user } = useFootoovine()

  return (
    <footer className="mt-14">
      {/* Sculpted curved silhouette transition into Night (#1E1A24) */}
      <div aria-hidden="true" className="relative w-full overflow-hidden leading-none">
        <svg
          viewBox="0 0 1440 72"
          preserveAspectRatio="none"
          className="block h-10 w-full sm:h-14"
        >
          <path
            d="M0,48 C240,8 480,68 760,36 C1040,4 1260,52 1440,24 L1440,72 L0,72 Z"
            fill="#4B4163"
            fillOpacity="0.35"
          />
          <path
            d="M0,56 C280,22 520,68 820,44 C1080,22 1280,58 1440,38 L1440,72 L0,72 Z"
            fill="#1E1A24"
          />
        </svg>
      </div>

      <div className="bg-[#1E1A24] px-4 pt-6 pb-28 text-white sm:px-6 md:pb-10 lg:px-8">
        <div className="mx-auto max-w-6xl space-y-8">
          {/* Top columns */}
          <div className="grid gap-8 md:grid-cols-12">
            <div className="space-y-3 md:col-span-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-[family-name:var(--font-logo)] text-2xl text-white">
                  Footoovine
                </span>
                <span className="rounded-full bg-[#4B4163] px-3 py-1 text-[11px] font-bold tracking-wide text-[#F2C4D2]">
                  Shop. Sell. Slay.
                </span>
              </div>
              <p className="max-w-xs text-xs leading-relaxed text-[#DCD6E3]">
                Donne une seconde vie aux vêtements, chaussures et accessoires que tu n’utilises
                plus. Achète et vends en confiance au Bénin.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-6 md:col-span-5">
              <div>
                <p className="text-xs font-bold tracking-wider text-[#F2C4D2] uppercase">
                  Découvrir
                </p>
                <ul className="mt-3 space-y-1 text-sm">
                  {DISCOVER_LINKS.map((item) => (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        className="inline-flex min-h-11 items-center text-[#EEEAF4] transition hover:text-[#F2C4D2]"
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <p className="text-xs font-bold tracking-wider text-[#F2C4D2] uppercase">
                  Vendre & aide
                </p>
                <ul className="mt-3 space-y-1 text-sm">
                  {HELP_LINKS.map((item) => (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        className="inline-flex min-h-11 items-center text-[#EEEAF4] transition hover:text-[#F2C4D2]"
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="md:col-span-3">
              <p className="text-xs font-bold tracking-wider text-[#F2C4D2] uppercase">
                Réseaux
              </p>
              <ul className="mt-3 flex flex-wrap items-center gap-2.5">
                {SOCIALS.map(({ name, href, external, Logo }) => {
                  const cls =
                    'press flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#1E1A24] ring-1 ring-white/15 transition hover:-translate-y-0.5'
                  return (
                    <li key={name}>
                      {external ? (
                        <a
                          href={href}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={name}
                          className={cls}
                        >
                          <Logo className="h-5 w-5" />
                        </a>
                      ) : (
                        <Link href={href} aria-label={name} className={cls}>
                          <Logo className="h-5 w-5" />
                        </Link>
                      )}
                    </li>
                  )
                })}
              </ul>
            </div>
          </div>

          {/* Inset light brand card (inspired by Flomodia) */}
          <div className="relative overflow-hidden rounded-[28px] bg-[#FAF8F6] p-6 text-[#1E1A24] sm:p-8">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-12 -right-12 h-40 w-40 rounded-full bg-[#EEEAF4]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute right-14 -bottom-10 h-24 w-24 rounded-full bg-[#F7E6EC]"
            />

            <div className="relative flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="font-[family-name:var(--font-logo)] text-[34px] leading-none text-[#1E1A24] sm:text-[46px]">
                  Footoovine
                </p>
                <p className="mt-2 text-sm font-semibold text-[#4B4163]">
                  Shop. Sell. Slay. · Seconde vie vérifiée à la main
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <Link
                  href="/catalogue"
                  className="press inline-flex h-11 items-center gap-2 rounded-full bg-[#4B4163] px-5 text-xs font-bold text-white"
                >
                  <span>Explorer le catalogue</span>
                  <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </Link>
                <Link
                  href="/compte/vendeur/proposer"
                  className="press inline-flex h-11 items-center rounded-full border border-[#4B4163] bg-white px-5 text-xs font-bold text-[#4B4163]"
                >
                  Vends ta pièce
                </Link>
              </div>
            </div>
          </div>

          {/* Bottom bar + hidden legal slot */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/15 pt-5 text-xs text-[#DCD6E3]">
            <p>© {new Date().getFullYear()} Footoovine · Shop. Sell. Slay.</p>

            {/* Place prévue pour les pages légales : liens masqués tant que les pages ne sont pas créées */}
            <div hidden aria-hidden="true" className="flex flex-wrap items-center gap-4">
              <span>Mentions légales</span>
              <span>CGU</span>
              <span>CGV</span>
              <span>Confidentialité</span>
            </div>

            {user?.isAdmin && (
              <Link href="/admin" className="font-semibold text-[#F2C4D2] hover:underline">
                Espace équipe
              </Link>
            )}
          </div>
        </div>
      </div>
    </footer>
  )
}
