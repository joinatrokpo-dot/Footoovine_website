'use client'

import { Menu, Search, X } from 'lucide-react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef } from 'react'

import { useFootoovine } from '@/context/FootoovineContext'

const MAIN_LINKS = [
  { href: '/', label: 'Accueil' },
  { href: '/bienvenue', label: 'Pépites du mois' },
  { href: '/catalogue', label: 'Catalogue' },
  { href: '/compte/vendeur', label: 'Vendre' },
  { href: '/comment-ca-marche', label: 'Comment ça marche' },
]
const MORE_LINKS = [
  { href: '/notre-histoire', label: 'Notre histoire' },
  { href: '/politique-de-vente', label: 'Politique de vente' },
  { href: '/contact', label: 'Contact' },
]

// Phone menu. Cart, favorites and account stay in MobileBottomNav.
// Native modal <dialog>: focus trap, Escape and inert page come from the browser.
export function MobileMenu({ onLogout }: { onLogout: () => Promise<void> }) {
  const pathname = usePathname()
  const router = useRouter()
  const { user } = useFootoovine()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const close = () => dialogRef.current?.close()

  // Rotating to the desktop layout hides the menu, and the phone's "back" changes the page under it:
  // close it, or the page would stay inert.
  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 48rem)')
    const onChange = () => dialogRef.current?.close()
    desktop.addEventListener('change', onChange)
    window.addEventListener('popstate', onChange)
    return () => {
      desktop.removeEventListener('change', onChange)
      window.removeEventListener('popstate', onChange)
    }
  }, [])

  const handleSearch = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const q = String(new FormData(e.currentTarget).get('q') ?? '').trim()
    close()
    router.push(q ? `/catalogue?q=${encodeURIComponent(q)}` : '/catalogue')
  }

  const mainLinks = user?.isAdmin ? [...MAIN_LINKS, { href: '/admin', label: 'Admin' }] : MAIN_LINKS
  const smallItem = 'flex min-h-11 w-full cursor-pointer items-center text-left text-[15px] text-[#DCD6E3] hover:text-white'
  const focus = 'rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F2C4D2]'

  return (
    <>
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        aria-haspopup="dialog"
        aria-label="Ouvrir le menu"
        className="press inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-[#1E1A24]"
      >
        <Menu aria-hidden="true" className="h-6 w-6" strokeWidth={1.8} />
      </button>

      <dialog
        ref={dialogRef}
        aria-label="Menu"
        // The panel fills the dialog, so a click on the dialog itself is a click on the backdrop.
        onClick={(e) => e.target === e.currentTarget && close()}
        className="ftv-menu m-0 h-dvh max-h-none w-[80vw] max-w-[340px] bg-[#1E1A24]/80 text-white backdrop-blur-xl backdrop:bg-[#1E1A24]/25"
      >
        <div className="flex min-h-full flex-col px-6 pt-2.5 pb-8">
          <button
            type="button"
            onClick={close}
            aria-label="Fermer le menu"
            className={`press -ml-3 inline-flex h-11 w-11 cursor-pointer items-center justify-center ${focus}`}
          >
            <X aria-hidden="true" className="h-6 w-6" strokeWidth={1.8} />
          </button>

          <form onSubmit={handleSearch} role="search" className="relative mt-4 border-b border-white/60 focus-within:border-[#F2C4D2]">
            <input
              type="search"
              name="q"
              placeholder="Rechercher une pièce"
              aria-label="Rechercher un article"
              className="h-12 w-full bg-transparent pr-12 text-base text-white placeholder:text-[#DCD6E3] focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Lancer la recherche"
              className={`absolute top-0.5 right-0 inline-flex h-11 w-11 cursor-pointer items-center justify-end ${focus}`}
            >
              <Search aria-hidden="true" className="h-5 w-5" strokeWidth={1.8} />
            </button>
          </form>

          <nav aria-label="Menu du site" className="mt-7 flex flex-1 flex-col">
            <ul>
              {mainLinks.map(({ href, label }) => {
                const active = href === '/' ? pathname === '/' : pathname.startsWith(href)
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      onClick={close}
                      aria-current={active ? 'page' : undefined}
                      className={`flex min-h-12 items-center font-[family-name:var(--font-display)] text-[21px] leading-7 font-bold [font-stretch:112%] ${focus} ${
                        active ? 'text-[#F2C4D2]' : 'text-white hover:text-[#F2C4D2]'
                      }`}
                    >
                      {label}
                    </Link>
                  </li>
                )
              })}
            </ul>

            <ul className="mt-auto pt-8">
              {MORE_LINKS.map(({ href, label }) => (
                <li key={href}>
                  <Link href={href} onClick={close} className={`${smallItem} ${focus}`}>
                    {label}
                  </Link>
                </li>
              ))}
              <li>
                {user ? (
                  <button
                    type="button"
                    onClick={() => {
                      close()
                      void onLogout()
                    }}
                    className={`${smallItem} ${focus}`}
                  >
                    Se déconnecter
                  </button>
                ) : (
                  <Link href="/connexion" onClick={close} className={`${smallItem} ${focus}`}>
                    Se connecter
                  </Link>
                )}
              </li>
            </ul>
          </nav>
        </div>
      </dialog>
    </>
  )
}
