'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'

import { useFootoovine } from '@/context/FootoovineContext'

// Floating plum pill of the lavender prototype (design/lavande/Accueil.dc.html).
function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

export function MobileBottomNav() {
  const pathname = usePathname()
  const { user, cartItems } = useFootoovine()

  const items = [
    {
      href: '/',
      label: 'Accueil',
      active: pathname === '/' || pathname.startsWith('/catalogue') || pathname.startsWith('/article'),
      activeBg: 'bg-[#EEEAF4]',
      icon: <path d="M4 10.5 12 4l8 6.5V20h-5v-6H9v6H4Z" />,
    },
    {
      href: '/favoris',
      label: 'Mes coups de cœur',
      active: pathname.startsWith('/favoris'),
      activeBg: 'bg-[#F7E6EC]',
      icon: <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />,
    },
    {
      href: '/panier',
      label: cartItems.length > 0 ? `Panier, ${cartItems.length} article${cartItems.length > 1 ? 's' : ''}` : 'Panier',
      active: pathname.startsWith('/panier'),
      activeBg: 'bg-[#EEEAF4]',
      badge: cartItems.length,
      icon: (
        <>
          <path d="M5 8h14l-1 12H6Z" />
          <path d="M9 8a3 3 0 0 1 6 0" />
        </>
      ),
    },
    {
      href: user ? '/compte/acheteur' : '/connexion',
      label: 'Mon compte',
      active: pathname.startsWith('/compte') || pathname.startsWith('/connexion') || pathname.startsWith('/inscription'),
      activeBg: 'bg-[#EEEAF4]',
      icon: (
        <>
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
        </>
      ),
    },
  ]

  return (
    <nav
      aria-label="Navigation principale"
      className="fixed bottom-[26px] left-1/2 z-40 flex -translate-x-1/2 gap-1.5 rounded-full bg-[#4B4163] p-1.5 [&_:focus-visible]:outline-[#F2C4D2]"
    >
      {items.map((it) => (
        <Link
          key={it.href}
          href={it.href}
          prefetch
          aria-label={it.label}
          aria-current={it.active ? 'page' : undefined}
          className={`press relative flex h-12 w-12 items-center justify-center rounded-full ${
            it.active ? `${it.activeBg} text-[#1E1A24]` : 'text-white'
          }`}
        >
          <Icon>{it.icon}</Icon>
          {it.badge ? (
            <span
              aria-hidden="true"
              className="absolute top-2 right-2 h-[9px] w-[9px] rounded-full border-2 border-[#4B4163] bg-[#F2C4D2]"
            />
          ) : null}
        </Link>
      ))}
    </nav>
  )
}
