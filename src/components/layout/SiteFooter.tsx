'use client'

import { Mail } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'

import {
  InstagramLogo,
  SnapchatLogo,
  TikTokLogo,
  WhatsAppLogo,
} from '@/components/layout/SocialLogos'

const SOCIALS = [
  {
    name: 'Snapchat',
    href: 'https://www.snapchat.com/add/footoovine.bj',
    external: true,
    Logo: SnapchatLogo,
  },
  {
    name: 'Instagram',
    href: 'https://www.instagram.com/footoovine.bj/',
    external: true,
    Logo: InstagramLogo,
  },
  {
    name: 'WhatsApp',
    href: '/contact',
    external: false,
    Logo: WhatsAppLogo,
  },
  {
    name: 'TikTok',
    href: 'https://www.tiktok.com/@footoovine.bj',
    external: true,
    Logo: TikTokLogo,
  },
]

const NAV = [
  { href: '/', label: 'Accueil' },
  { href: '/catalogue', label: 'Catalogue' },
  { href: '/compte/vendeur', label: 'Espace vendeur' },
  { href: '/compte/acheteur', label: 'Espace acheteur' },
  { href: '/comment-ca-marche', label: 'Comment ça marche' },
  { href: '/politique-de-vente', label: 'Politique de vente' },
  { href: '/contact', label: 'Contact & réseaux' },
]

// Closed: only "Navigation". Open: the rest slides down (grid-rows 0fr → 1fr).
export function SiteFooter() {
  const [open, setOpen] = useState(false)

  return (
    <footer className="mt-12 rounded-t-[32px] bg-white px-5 pt-5 pb-28">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="footer-content"
        className="flex min-h-11 w-full cursor-pointer items-center justify-between text-sm font-bold text-[#1E1A24]"
      >
        Navigation
        <svg
          aria-hidden="true"
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`transition-transform duration-300 motion-reduce:transition-none ${open ? 'rotate-180' : ''}`}
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      <div
        id="footer-content"
        inert={!open}
        className={`grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(.16,1,.3,1)] motion-reduce:transition-none ${
          open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="overflow-hidden">
          <ul className="space-y-2 pt-2 text-sm text-[#6B6573]">
            {NAV.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="transition hover:text-[#4B4163]">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>

          <ul className="mt-6 flex items-center gap-2.5">
            {SOCIALS.map(({ name, href, external, Logo }) => {
              const cls =
                'flex h-11 w-11 items-center justify-center rounded-full border border-[#DCD6E3] bg-[#F4F1F6] transition hover:-translate-y-0.5 hover:border-[#4B4163]'
              return (
                <li key={name}>
                  {external ? (
                    <a href={href} target="_blank" rel="noreferrer" aria-label={name} className={cls}>
                      <Logo className="h-6 w-6" />
                    </a>
                  ) : (
                    <Link href={href} aria-label={name} className={cls}>
                      <Logo className="h-6 w-6" />
                    </Link>
                  )}
                </li>
              )
            })}
          </ul>
          <p className="mt-2 text-sm font-bold text-[#1E1A24]">footoovine.bj</p>
          <p className="mt-3 flex items-center gap-2 text-sm text-[#6B6573]">
            <Mail className="h-4 w-4 shrink-0 text-[#4B4163]" />
            <a href="mailto:contact@footoovine.bj" className="transition hover:text-[#4B4163]">
              contact@footoovine.bj
            </a>
          </p>

          <div className="mt-6 flex items-center justify-between gap-3 border-t border-[#DCD6E3] pt-4 text-xs text-[#6B6573]">
            <p>© {new Date().getFullYear()} footoovine.bj</p>
            <Link href="/admin" className="font-semibold text-[#4B4163] hover:underline">
              Espace équipe
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
