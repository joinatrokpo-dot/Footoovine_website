'use client'

import { Heart, Home, Plus, Search, User } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

import { useFootoovine } from '@/context/FootoovineContext'

export function MobileBottomNav() {
  const pathname = usePathname()
  const { user, favorites } = useFootoovine()

  const isHome = pathname === '/'
  const isCatalog = pathname.startsWith('/catalogue') || pathname.startsWith('/acheter')
  const isSeller = pathname.startsWith('/compte/vendeur') || pathname.startsWith('/vendeur')
  const isBuyer = pathname.startsWith('/compte/acheteur') || pathname.startsWith('/connexion')

  return (
    <nav
      aria-label="Navigation mobile"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E9E2F7] bg-white/95 backdrop-blur md:hidden"
    >
      <div className="mx-auto grid h-16 max-w-md grid-cols-5 items-center px-2">
        <Link
          href="/"
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition ${
            isHome ? 'text-[#6D28D9]' : 'text-[#6B6880]'
          }`}
        >
          <Home className="h-5 w-5" />
          <span>Accueil</span>
        </Link>

        <Link
          href="/catalogue"
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition ${
            isCatalog ? 'text-[#6D28D9]' : 'text-[#6B6880]'
          }`}
        >
          <Search className="h-5 w-5" />
          <span>Chiner</span>
        </Link>

        <Link
          href="/compte/vendeur"
          aria-label="Vendre un article"
          className="flex flex-col items-center justify-center"
        >
          <span
            className={`-mt-5 flex h-12 w-12 items-center justify-center rounded-full shadow-[0_12px_28px_-10px_rgba(124,58,237,0.5)] transition ${
              isSeller ? 'bg-[#6D28D9] text-white' : 'bg-[#7C3AED] text-white'
            }`}
          >
            <Plus className="h-6 w-6" />
          </span>
          <span className="mt-0.5 text-[11px] font-bold text-[#6D28D9]">Vendre</span>
        </Link>

        <Link
          href="/catalogue?favoris=1"
          className="relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-[#6B6880]"
        >
          <Heart
            className={`h-5 w-5 ${
              favorites.length > 0 ? 'fill-[#EC4899] text-[#EC4899]' : 'text-[#6B6880]'
            }`}
          />
          <span>Favoris</span>
        </Link>

        <Link
          href={user ? '/compte/acheteur' : '/connexion'}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition ${
            isBuyer ? 'text-[#6D28D9]' : 'text-[#6B6880]'
          }`}
        >
          <User className="h-5 w-5" />
          <span>{user ? 'Compte' : 'Connexion'}</span>
        </Link>
      </div>
    </nav>
  )
}
