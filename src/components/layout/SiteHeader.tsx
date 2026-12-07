'use client'

import { Bell, Heart, ShieldCheck, ShoppingCart } from 'lucide-react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'

import { BrandLogo } from '@/components/layout/BrandLogo'
import { useFootoovine } from '@/context/FootoovineContext'

export function SiteHeader() {
  const pathname = usePathname()
  const router = useRouter()
  const {
    cartItems,
    favorites,
    favoritesOnly,
    setFavoritesOnly,
    unreadNotificationsCount,
    setCartOpen,
  } = useFootoovine()

  const isWelcome = pathname === '/'
  const isAcheteur = pathname.startsWith('/acheter')
  const isVendeur = pathname.startsWith('/vendeur')
  const isAdmin = pathname.startsWith('/admin')

  const handleFavoritesClick = () => {
    setFavoritesOnly((prev) => !prev)
    if (!isAcheteur) {
      router.push('/acheter#catalogue')
    } else {
      document.getElementById('catalogue')?.scrollIntoView({ behavior: 'smooth' })
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[#EDE9FE] bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Logo Footoovine -> retour Bienvenue */}
        <Link
          href="/"
          className="shrink-0 rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7C3AED] focus-visible:ring-offset-2"
        >
          <BrandLogo />
        </Link>

        {isWelcome ? (
          /* Header épuré sur l'écran de bienvenue */
          <div className="flex items-center gap-3">
            <Link
              href="/acheter"
              className="hidden text-sm font-semibold text-[#6B6880] transition hover:text-[#6D28D9] sm:inline-block"
            >
              Acheter
            </Link>
            <Link
              href="/vendeur"
              className="hidden text-sm font-semibold text-[#6B6880] transition hover:text-[#6D28D9] sm:inline-block"
            >
              Vendre
            </Link>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#EDE9FE] bg-white px-3.5 py-2 text-xs font-semibold text-[#6B6880] transition hover:border-[#7C3AED] hover:text-[#6D28D9]"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#7C3AED]" />
              <span>Admin</span>
            </Link>
          </div>
        ) : (
          <>
            {/* Navigation principale sobre et espacée */}
            <nav
              aria-label="Navigation principale"
              className="hidden items-center gap-7 md:flex"
            >
              <Link
                href="/acheter"
                className={`relative py-2 text-sm font-bold transition ${
                  isAcheteur ? 'text-[#7C3AED]' : 'text-[#6B6880] hover:text-[#2E1065]'
                }`}
              >
                Acheter
                {isAcheteur && (
                  <span className="absolute right-0 bottom-0 left-0 h-0.5 rounded-full bg-[#7C3AED]" />
                )}
              </Link>

              <Link
                href="/vendeur"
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
                href="/acheter#suivi-commandes"
                className="py-2 text-sm font-semibold text-[#6B6880] transition hover:text-[#2E1065]"
              >
                Mes commandes
              </Link>

              <Link
                href="/admin"
                className={`relative py-2 text-sm font-semibold transition ${
                  isAdmin ? 'text-[#7C3AED]' : 'text-[#6B6880] hover:text-[#2E1065]'
                }`}
              >
                Admin
                {isAdmin && (
                  <span className="absolute right-0 bottom-0 left-0 h-0.5 rounded-full bg-[#7C3AED]" />
                )}
              </Link>
            </nav>

            {/* Actions utilisateur compactes */}
            <div className="flex shrink-0 items-center gap-2">
              {/* Switch rapide mobile Acheter / Vendre */}
              <div className="flex items-center gap-1 md:hidden">
                <Link
                  href="/acheter"
                  className={`rounded-xl px-2.5 py-1.5 text-xs font-bold ${
                    isAcheteur ? 'bg-[#F3EEFF] text-[#6D28D9]' : 'text-[#6B6880]'
                  }`}
                >
                  Acheter
                </Link>
                <Link
                  href="/vendeur"
                  className={`rounded-xl px-2.5 py-1.5 text-xs font-bold ${
                    isVendeur ? 'bg-[#F3EEFF] text-[#6D28D9]' : 'text-[#6B6880]'
                  }`}
                >
                  Vendre
                </Link>
              </div>

              <Link
                href="/acheter#suivi-commandes"
                aria-label="Notifications de commande et retours"
                className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#EDE9FE] bg-white text-[#2E1065] transition hover:border-[#7C3AED] hover:text-[#6D28D9]"
              >
                <Bell className="h-4 w-4" />
                {unreadNotificationsCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#EC4899] px-1 text-[10px] font-bold text-white tabular-nums">
                    {unreadNotificationsCount}
                  </span>
                )}
              </Link>

              <button
                type="button"
                onClick={handleFavoritesClick}
                aria-label="Afficher mes favoris"
                aria-pressed={favoritesOnly}
                className={`inline-flex h-10 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition cursor-pointer ${
                  favoritesOnly
                    ? 'border-[#7C3AED] bg-[#F3EEFF] text-[#6D28D9]'
                    : 'border-[#EDE9FE] bg-white text-[#2E1065] hover:border-[#7C3AED]'
                }`}
              >
                <Heart
                  className={`h-4 w-4 ${
                    favorites.length > 0 ? 'fill-[#EC4899] text-[#EC4899]' : 'text-[#6B6880]'
                  }`}
                />
                <span className="tabular-nums text-[#6D28D9]">{favorites.length}</span>
              </button>

              <button
                type="button"
                onClick={() => setCartOpen(true)}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#7C3AED] px-3.5 text-xs font-bold text-white shadow-sm shadow-[#7C3AED]/20 transition hover:bg-[#6D28D9] cursor-pointer"
              >
                <ShoppingCart className="h-4 w-4" />
                <span className="hidden sm:inline">Panier</span>
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-white/20 px-1 text-[11px] font-bold tabular-nums">
                  {cartItems.length}
                </span>
              </button>
            </div>
          </>
        )}
      </div>
    </header>
  )
}
