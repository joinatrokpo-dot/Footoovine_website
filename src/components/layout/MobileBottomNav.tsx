'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'

import { useFootoovine } from '@/context/FootoovineContext'

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

// Notched white mobile bar with glowing plum/rose active circle (inspired by screenshot 7).
export function MobileBottomNav() {
  const pathname = usePathname()
  const { user, cartItems, cartPulseKey } = useFootoovine()

  const items = [
    {
      href: '/',
      label: 'Accueil',
      active: pathname === '/' || pathname.startsWith('/catalogue') || pathname.startsWith('/article'),
      icon: <path d="M4 10.5 12 4l8 6.5V20h-5v-6H9v6H4Z" />,
    },
    {
      href: '/favoris',
      label: 'Mes coups de cœur',
      active: pathname.startsWith('/favoris'),
      icon: <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />,
    },
    // The team doesn't buy: it follows the deliveries instead.
    user?.isAdmin
      ? {
          href: '/admin?section=commandes',
          label: 'Commandes',
          active: pathname.startsWith('/admin'),
          icon: (
            <>
              <path d="M4 8l8-4 8 4v8l-8 4-8-4Z" />
              <path d="m4 8 8 4 8-4M12 12v8" />
            </>
          ),
        }
      : {
          href: '/panier',
          label:
            cartItems.length > 0
              ? `Panier, ${cartItems.length} article${cartItems.length > 1 ? 's' : ''}`
              : 'Panier',
          active: pathname.startsWith('/panier'),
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
      active:
        pathname.startsWith('/compte') ||
        pathname.startsWith('/connexion') ||
        pathname.startsWith('/inscription'),
      icon: (
        <>
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
        </>
      ),
    },
  ]

  const activeIndex = items.findIndex((it) => it.active)
  const hasActive = activeIndex >= 0

  return (
    <nav
      aria-label="Navigation principale"
      className="fixed inset-x-0 bottom-0 z-40 md:hidden"
    >
      {/* Background bar: sculpted notch under active tab, or clean white top-rounded bar otherwise */}
      {hasActive ? (
        <div
          aria-hidden="true"
          className="pointer-events-none flex h-16 w-full items-end drop-shadow-[0_-8px_20px_rgba(30,26,36,0.12)]"
        >
          <div
            className="h-16 rounded-tl-[20px] bg-white"
            style={{ width: `calc(${(activeIndex + 0.5) * 25}% - 48px)` }}
          />
          <svg
            viewBox="0 0 96 64"
            className="h-16 w-[96px] shrink-0"
            preserveAspectRatio="none"
          >
            <path
              d="M0,0 C22,0 24,36 48,36 C72,36 74,0 96,0 L96,64 L0,64 Z"
              fill="#FFFFFF"
            />
          </svg>
          <div className="h-16 flex-1 rounded-tr-[20px] bg-white" />
        </div>
      ) : (
        <div
          aria-hidden="true"
          className="pointer-events-none h-16 w-full rounded-t-[24px] bg-white shadow-[0_-8px_24px_-8px_rgba(30,26,36,0.12)]"
        />
      )}

      {/* Navigation links aligned over the 4 columns */}
      <div className="absolute inset-x-0 top-0 grid h-16 grid-cols-4 items-center">
        {items.map((it) => (
          <Link
            key={it.href}
            href={it.href}
            prefetch
            aria-label={it.label}
            aria-current={it.active ? 'page' : undefined}
            className="press relative flex h-16 items-center justify-center"
          >
            <span
              className={`relative flex items-center justify-center rounded-full transition-transform duration-200 ${
                it.active
                  ? 'h-12 w-12 -translate-y-4 bg-gradient-to-br from-[#4B4163] to-[#9A4864] text-white shadow-[0_10px_22px_-4px_rgba(154,72,100,0.5)]'
                  : 'h-11 w-11 text-[#6B6573]'
              }`}
            >
              <Icon>{it.icon}</Icon>
              {it.badge ? (
                <span
                  key={it.href === '/panier' ? `bottom-cart-badge-${cartPulseKey}` : undefined}
                  aria-hidden="true"
                  className={`absolute flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold tabular-nums ${
                    it.href === '/panier' && cartPulseKey > 0 ? 'ftv-cart-pulse' : ''
                  } ${
                    it.active
                      ? '-top-0.5 -right-0.5 border-2 border-white bg-[#F2C4D2] text-[#1E1A24]'
                      : 'top-1 right-1 bg-[#C2647F] text-white'
                  }`}
                >
                  {it.badge}
                </span>
              ) : null}
            </span>
          </Link>
        ))}
      </div>
    </nav>
  )
}
