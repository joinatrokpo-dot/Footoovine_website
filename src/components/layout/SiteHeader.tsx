'use client'

import { Heart, LogOut, ShieldCheck, ShoppingCart, User } from 'lucide-react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'

import { BrandLogo } from '@/components/layout/BrandLogo'
import { NotificationBell } from '@/components/layout/NotificationBell'
import { useFootoovine } from '@/context/FootoovineContext'
import { logout } from '@/lib/actions/auth'

export function SiteHeader() {
  const pathname = usePathname()
  const router = useRouter()
  const { user, cartItems, favorites, setCartOpen, showToast } = useFootoovine()

  const isWelcome = pathname === '/'
  const isCatalogue =
    pathname.startsWith('/catalogue') ||
    pathname.startsWith('/acheter') ||
    pathname.startsWith('/article')
  const isVendeur = pathname.startsWith('/compte/vendeur') || pathname.startsWith('/vendeur')
  const isAcheteur = pathname.startsWith('/compte/acheteur')
  const isContact = pathname.startsWith('/contact')
  const isAdmin = pathname.startsWith('/admin')

  const handleLogout = async () => {
    await logout()
    showToast('À bientôt sur Footoovine.')
    router.push('/')
    router.refresh()
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[#E9E2F7] bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="shrink-0 rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7C3AED] focus-visible:ring-offset-2"
        >
          <BrandLogo />
        </Link>

        {/* Navigation principale desktop */}
        <nav aria-label="Navigation principale" className="hidden items-center gap-7 md:flex">
          <Link
            href="/catalogue"
            className={`relative py-2 text-sm font-bold transition ${
              isCatalogue ? 'text-[#7C3AED]' : 'text-[#6B6880] hover:text-[#2E1065]'
            }`}
          >
            Catalogue
            {isCatalogue && (
              <span className="absolute right-0 bottom-0 left-0 h-0.5 rounded-full bg-[#7C3AED]" />
            )}
          </Link>

          <Link
            href="/compte/vendeur"
            className={`relative py-2 text-sm font-bold transition ${
              isVendeur ? 'text-[#7C3AED]' : 'text-[#6B6880] hover:text-[#2E1065]'
            }`}
          >
            Vendre
            {isVendeur && (
              <span className="absolute right-0 bottom-0 left-0 h-0.5 rounded-full bg-[#7C3AED]" />
            )}
          </Link>

          <Link
            href="/compte/acheteur"
            className={`relative py-2 text-sm font-semibold transition ${
              isAcheteur ? 'text-[#7C3AED]' : 'text-[#6B6880] hover:text-[#2E1065]'
            }`}
          >
            Mes commandes
            {isAcheteur && (
              <span className="absolute right-0 bottom-0 left-0 h-0.5 rounded-full bg-[#7C3AED]" />
            )}
          </Link>

          <Link
            href="/contact"
            className={`relative py-2 text-sm font-semibold transition ${
              isContact ? 'text-[#7C3AED]' : 'text-[#6B6880] hover:text-[#2E1065]'
            }`}
          >
            Contact
            {isContact && (
              <span className="absolute right-0 bottom-0 left-0 h-0.5 rounded-full bg-[#7C3AED]" />
            )}
          </Link>

          {user?.isAdmin && (
            <Link
              href="/admin"
              className={`relative inline-flex items-center gap-1.5 py-2 text-sm font-semibold transition ${
                isAdmin ? 'text-[#7C3AED]' : 'text-[#6B6880] hover:text-[#2E1065]'
              }`}
            >
              <ShieldCheck className="h-4 w-4 text-[#7C3AED]" />
              <span>Admin</span>
              {isAdmin && (
                <span className="absolute right-0 bottom-0 left-0 h-0.5 rounded-full bg-[#7C3AED]" />
              )}
            </Link>
          )}
        </nav>

        {/* Actions utilisateur */}
        <div className="flex shrink-0 items-center gap-2">
          {!isWelcome && <NotificationBell />}

          <Link
            href="/catalogue?favoris=1"
            aria-label="Mes favoris"
            className="hidden h-10 items-center gap-1.5 rounded-full border border-[#E9E2F7] bg-white px-3 text-xs font-bold text-[#2E1065] transition hover:border-[#7C3AED] sm:inline-flex"
          >
            <Heart
              className={`h-4 w-4 ${
                favorites.length > 0 ? 'fill-[#EC4899] text-[#EC4899]' : 'text-[#6B6880]'
              }`}
            />
            <span className="tabular-nums text-[#6D28D9]">{favorites.length}</span>
          </Link>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label="Ouvrir le panier"
            className="inline-flex h-10 items-center gap-2 rounded-full bg-[#7C3AED] px-3.5 text-xs font-bold text-white shadow-sm shadow-[#7C3AED]/20 transition hover:bg-[#6D28D9] cursor-pointer"
          >
            <ShoppingCart className="h-4 w-4" />
            <span className="hidden sm:inline">Panier</span>
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#5B21B6] px-1 text-[11px] font-bold text-white tabular-nums">
              {cartItems.length}
            </span>
          </button>

          {user ? (
            <div className="hidden items-center gap-1.5 sm:flex">
              <Link
                href="/compte/acheteur"
                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#E9E2F7] bg-[#F3EEFF] px-3.5 text-xs font-bold text-[#6D28D9] transition hover:border-[#7C3AED]"
              >
                <User className="h-3.5 w-3.5" />
                <span className="max-w-28 truncate">{user.firstName || user.email}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Se déconnecter"
                title="Se déconnecter"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E9E2F7] bg-white text-[#6B6880] transition hover:border-[#7C3AED] hover:text-[#2E1065] cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <Link
              href="/connexion"
              className="hidden h-10 items-center rounded-full border border-[#7C3AED] bg-white px-4 text-xs font-bold text-[#6D28D9] transition hover:bg-[#F3EEFF] sm:inline-flex"
            >
              Connexion
            </Link>
          )}
        </div>
      </div>
    </header>
  )
}
