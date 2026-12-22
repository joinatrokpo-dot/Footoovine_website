'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'

import { PushToggle } from '@/components/ui/PushToggle'
import { useFootoovine } from '@/context/FootoovineContext'
import { logout } from '@/lib/actions/auth'
import { releasePush } from '@/lib/pushClient'

// "Mon compte" hub: the lavender prototype has no site header, so selling, admin and logout live here.
export function AccountMenu() {
  const router = useRouter()
  const { user, showToast } = useFootoovine()

  const links = [
    { href: '/compte/vendeur/proposer', label: 'Vends ta pièce', strong: true },
    { href: '/compte/vendeur', label: 'Mon espace vendeur(se)' },
    { href: '/favoris', label: 'Mes coups de cœur' },
    { href: '/notre-histoire', label: 'Notre histoire' },
    ...(user?.isAdmin ? [{ href: '/admin', label: 'Espace admin' }] : []),
  ]

  const handleLogout = async () => {
    await releasePush()
    await logout()
    showToast('À bientôt sur Footoovine.')
    router.push('/')
    router.refresh()
  }

  return (
    <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
      <p className="text-[13px] text-[#6B6573]">Bonjour{user?.firstName ? ` ${user.firstName}` : ''}</p>
      <h1 className="text-[28px] leading-[34px]">Mon compte</h1>
      <ul className="mt-[18px] overflow-hidden rounded-[22px] bg-white">
        {links.map((l) => (
          <li key={l.href} className="border-b border-[#F4F1F6] last:border-0">
            <Link
              href={l.href}
              className={`flex min-h-[52px] items-center justify-between px-4 text-[15px] ${l.strong ? 'font-semibold text-[#4B4163]' : ''}`}
            >
              {l.label}
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="m9 5 7 7-7 7" />
              </svg>
            </Link>
          </li>
        ))}
      </ul>
      <PushToggle />
      <button
        type="button"
        onClick={handleLogout}
        className="press mt-3 flex h-12 w-full cursor-pointer items-center justify-center rounded-full border-[1.5px] border-[#1E1A24] text-sm font-semibold"
      >
        Se déconnecter
      </button>
    </div>
  )
}
