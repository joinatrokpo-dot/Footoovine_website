'use client'

import { Heart, LogOut, Search, ShieldCheck, ShoppingBag, User, X } from 'lucide-react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useState } from 'react'

import { BrandLogo } from '@/components/layout/BrandLogo'
import { NotificationBell } from '@/components/layout/NotificationBell'
import { useFootoovine } from '@/context/FootoovineContext'
import { logout } from '@/lib/actions/auth'
import { releasePush } from '@/lib/pushClient'

export function SiteHeader() {
  const pathname = usePathname()
  const router = useRouter()
  const { user, cartItems, cartPulseKey, favorites, setCartOpen, showToast } = useFootoovine()

  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  const isCatalogue =
    pathname.startsWith('/catalogue') ||
    pathname.startsWith('/acheter') ||
    pathname.startsWith('/article')
  const isVendeur = pathname.startsWith('/compte/vendeur') || pathname.startsWith('/vendeur')
  const isHowItWorks = pathname.startsWith('/comment-ca-marche')
  const isAdmin = pathname.startsWith('/admin')

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const q = searchQuery.trim()
    setMobileSearchOpen(false)
    router.push(q ? `/catalogue?q=${encodeURIComponent(q)}` : '/catalogue')
  }

  const handleLogout = async () => {
    await releasePush()
    await logout()
    showToast('À bientôt sur Footoovine.')
    router.push('/')
    router.refresh()
  }

  const handleDesktopCartClick = () => {
    if (!user) {
      showToast('Connecte-toi pour accéder à ton panier.')
      router.push('/connexion?next=/panier')
      return
    }
    setCartOpen(true)
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[#DCD6E3] bg-white/95 backdrop-blur-md">
      {/* Desktop header */}
      <div className="mx-auto hidden h-[76px] max-w-6xl items-center justify-between gap-3 px-4 md:flex lg:gap-4 lg:px-6">
        <div className="flex items-center gap-3 lg:gap-6">
          <Link
            href="/"
            className="inline-flex min-h-11 shrink-0 items-center rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4B4163] focus-visible:ring-offset-2"
          >
            <BrandLogo className="w-[140px] lg:w-[168px]" />
          </Link>

          <nav
            aria-label="Navigation principale"
            className="flex items-center gap-1 rounded-full bg-[#F4F1F6] p-1"
          >
            <Link
              href="/catalogue"
              className={`inline-flex min-h-11 items-center whitespace-nowrap rounded-full px-3.5 text-xs font-bold transition md:min-h-10 lg:px-4 ${
                isCatalogue
                  ? 'bg-[#4B4163] text-white'
                  : 'text-[#6B6573] hover:text-[#1E1A24]'
              }`}
            >
              Catalogue
            </Link>
            <Link
              href="/compte/vendeur"
              className={`inline-flex min-h-11 items-center whitespace-nowrap rounded-full px-3.5 text-xs font-bold transition md:min-h-10 lg:px-4 ${
                isVendeur ? 'bg-[#4B4163] text-white' : 'text-[#6B6573] hover:text-[#1E1A24]'
              }`}
            >
              Vendre
            </Link>
            <Link
              href="/comment-ca-marche"
              className={`hidden min-h-10 items-center whitespace-nowrap rounded-full px-4 text-xs font-bold transition lg:inline-flex ${
                isHowItWorks
                  ? 'bg-[#4B4163] text-white'
                  : 'text-[#6B6573] hover:text-[#1E1A24]'
              }`}
            >
              Comment ça marche
            </Link>
            {user?.isAdmin && (
              <Link
                href="/admin"
                className={`inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-xs font-bold transition lg:px-4 ${
                  isAdmin ? 'bg-[#1E1A24] text-white' : 'text-[#4B4163] hover:bg-white'
                }`}
              >
                <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5" />
                <span>Admin</span>
              </Link>
            )}
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-2 lg:gap-2.5">
          <form onSubmit={handleSearch} className="relative hidden items-center lg:flex">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#6B6573]"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher une pièce…"
              aria-label="Rechercher un article"
              className="h-10 w-52 rounded-full border border-[#DCD6E3] bg-[#F4F1F6] pr-3.5 pl-9 text-xs text-[#1E1A24] placeholder:text-[#6B6573] transition focus:w-64 focus:border-[#4B4163] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4B4163]/40"
            />
          </form>

          <Link
            href="/catalogue"
            aria-label="Rechercher un article"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#DCD6E3] bg-white text-[#1E1A24] transition hover:border-[#4B4163] lg:hidden"
          >
            <Search aria-hidden="true" className="h-4 w-4" />
          </Link>

          <NotificationBell />

          <Link
            href="/favoris"
            aria-label="Mes coups de cœur"
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#DCD6E3] bg-white px-3 text-xs font-bold text-[#1E1A24] transition hover:border-[#4B4163]"
          >
            <Heart
              aria-hidden="true"
              className={`h-4 w-4 ${
                favorites.length > 0 ? 'fill-[#C2647F] text-[#C2647F]' : 'text-[#6B6573]'
              }`}
            />
            <span className="tabular-nums text-[#4B4163]">{favorites.length}</span>
          </Link>

          <button
            type="button"
            onClick={handleDesktopCartClick}
            aria-label={`Panier, ${cartItems.length} article${cartItems.length > 1 ? 's' : ''}`}
            className="press inline-flex h-11 cursor-pointer items-center gap-2 rounded-full bg-[#4B4163] px-3 text-xs font-bold text-white shadow-sm shadow-[#4B4163]/20 md:h-10 lg:px-3.5"
          >
            <ShoppingBag aria-hidden="true" className="h-4 w-4" />
            <span className="hidden lg:inline">Panier</span>
            <span
              key={`desktop-cart-badge-${cartPulseKey}`}
              className={`flex h-5 min-w-5 items-center justify-center rounded-full bg-[#D98FA6] px-1.5 text-[11px] font-bold text-[#1E1A24] tabular-nums ${
                cartPulseKey > 0 ? 'ftv-cart-pulse' : ''
              }`}
            >
              {cartItems.length}
            </span>
          </button>

          {user ? (
            <div className="flex items-center gap-1.5">
              <Link
                href="/compte/acheteur"
                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#DCD6E3] bg-[#EEEAF4] px-3.5 text-xs font-bold text-[#4B4163] transition hover:border-[#4B4163]"
              >
                <User aria-hidden="true" className="h-3.5 w-3.5" />
                <span className="max-w-28 truncate">{user.firstName || user.email}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Se déconnecter"
                title="Se déconnecter"
                className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#DCD6E3] bg-white text-[#6B6573] transition hover:border-[#4B4163] hover:text-[#1E1A24]"
              >
                <LogOut aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <Link
              href="/connexion"
              className="inline-flex h-10 items-center rounded-full border border-[#4B4163] bg-white px-4 text-xs font-bold text-[#4B4163] transition hover:bg-[#EEEAF4]"
            >
              Connexion
            </Link>
          )}
        </div>
      </div>

      {/* Mobile header: lightweight, main nav stays in MobileBottomNav */}
      <div className="px-4 md:hidden">
        <div className="flex h-16 items-center justify-between gap-2">
          <Link
            href="/"
            className="inline-flex min-h-11 min-w-0 items-center rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4B4163]"
          >
            <BrandLogo className="w-[150px]" />
          </Link>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setMobileSearchOpen((v) => !v)}
              aria-expanded={mobileSearchOpen}
              aria-label={mobileSearchOpen ? 'Fermer la recherche' : 'Rechercher'}
              className="press inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[#DCD6E3] bg-white text-[#1E1A24]"
            >
              {mobileSearchOpen ? (
                <X aria-hidden="true" className="h-4 w-4" />
              ) : (
                <Search aria-hidden="true" className="h-4 w-4" />
              )}
            </button>

            <NotificationBell />

            <Link
              href="/panier"
              aria-label={
                cartItems.length > 0
                  ? `Panier, ${cartItems.length} article${cartItems.length > 1 ? 's' : ''}`
                  : 'Panier'
              }
              className="press relative inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#DCD6E3] bg-white text-[#1E1A24]"
            >
              <ShoppingBag aria-hidden="true" className="h-4 w-4" />
              {cartItems.length > 0 && (
                <span
                  key={`mobile-cart-badge-${cartPulseKey}`}
                  className={`absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#C2647F] px-1 text-[10px] font-bold text-white tabular-nums ${
                    cartPulseKey > 0 ? 'ftv-cart-pulse' : ''
                  }`}
                >
                  {cartItems.length}
                </span>
              )}
            </Link>

            <Link
              href={user ? '/compte/acheteur' : '/connexion'}
              aria-label={user ? 'Mon compte' : 'Connexion'}
              className={`press inline-flex h-11 w-11 items-center justify-center rounded-full border ${
                user
                  ? 'border-[#4B4163] bg-[#EEEAF4] text-[#4B4163]'
                  : 'border-[#DCD6E3] bg-white text-[#1E1A24]'
              }`}
            >
              <User aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>
        </div>

        {mobileSearchOpen && (
          <form onSubmit={handleSearch} className="pb-3">
            <div className="relative flex items-center gap-2">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#6B6573]"
              />
              <input
                type="search"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher un article…"
                aria-label="Rechercher un article"
                className="h-11 flex-1 rounded-full border border-[#DCD6E3] bg-[#F4F1F6] pr-4 pl-10 text-sm text-[#1E1A24] placeholder:text-[#6B6573] focus:border-[#4B4163] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4B4163]/40"
              />
              <button
                type="submit"
                className="press h-11 cursor-pointer rounded-full bg-[#4B4163] px-4 text-xs font-bold text-white"
              >
                Voir
              </button>
            </div>
          </form>
        )}
      </div>
    </header>
  )
}
