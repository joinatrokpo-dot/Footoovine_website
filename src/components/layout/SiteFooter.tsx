import { Mail } from 'lucide-react'
import Link from 'next/link'

import { BrandLogo } from '@/components/layout/BrandLogo'
import {
  InstagramLogo,
  SnapchatLogo,
  TikTokLogo,
  WhatsAppLogo,
} from '@/components/layout/SocialLogos'

const SOCIALS = [
  { name: 'Snapchat', handle: 'footoovine.bj', Logo: SnapchatLogo },
  { name: 'Instagram', handle: 'footoovine.bj', Logo: InstagramLogo },
  { name: 'WhatsApp', handle: 'footoovine.bj', Logo: WhatsAppLogo },
  { name: 'TikTok', handle: 'footoovine.bj', Logo: TikTokLogo },
]

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-[#E9E2F7] bg-white pb-20 md:pb-0">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-12">
          <div className="md:col-span-4">
            <Link href="/" className="inline-block">
              <BrandLogo />
            </Link>
            <p className="mt-3 text-sm text-[#6B6880]">
              Vide-dressing local et convivial au Bénin. Tri, vends, fais plaisir.
            </p>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-sm font-bold text-[#2E1065]">Navigation</h3>
            <ul className="mt-3 space-y-2 text-sm text-[#6B6880]">
              <li>
                <Link href="/" className="transition hover:text-[#6D28D9]">
                  Accueil
                </Link>
              </li>
              <li>
                <Link href="/catalogue" className="transition hover:text-[#6D28D9]">
                  Catalogue
                </Link>
              </li>
              <li>
                <Link href="/compte/vendeur" className="transition hover:text-[#6D28D9]">
                  Espace vendeur
                </Link>
              </li>
              <li>
                <Link href="/compte/acheteur" className="transition hover:text-[#6D28D9]">
                  Espace acheteur
                </Link>
              </li>
              <li>
                <Link href="/contact" className="transition hover:text-[#6D28D9]">
                  Contact & réseaux
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-5">
            <h3 className="text-sm font-bold text-[#2E1065]">Réseaux & Contact</h3>
            <ul className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {SOCIALS.map(({ name, handle, Logo }) => (
                <li
                  key={name}
                  className="flex items-center gap-2.5 rounded-2xl border border-[#E9E2F7] bg-[#FAF9FC] px-3 py-2 text-sm"
                >
                  <Logo className="h-7 w-7 shrink-0" />
                  <div className="min-w-0 leading-tight">
                    <p className="text-[11px] font-medium text-[#6B6880]">{name}</p>
                    <p className="truncate font-bold text-[#2E1065]">{handle}</p>
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-3 flex items-center gap-2 text-sm text-[#6B6880]">
              <Mail className="h-4 w-4 shrink-0 text-[#7C3AED]" />
              <span>contact@footoovine.bj</span>
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[#E9E2F7] pt-5 text-xs text-[#6B6880]">
          <p>© {new Date().getFullYear()} footoovine.bj</p>
          <Link href="/admin" className="font-semibold text-[#6D28D9] hover:underline">
            Espace équipe
          </Link>
        </div>
      </div>
    </footer>
  )
}
