'use client'

import Link from 'next/link'
import type { ReactNode } from 'react'

import { INTRO_SEEN_KEY } from '@/components/sections/home/WelcomeView'

// Leaving the intro (Passer, Suivant…) marks it seen for this visit, so the home page stops redirecting.
export function IntroLink({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  return (
    <Link href={href} className={className} onClick={() => sessionStorage.setItem(INTRO_SEEN_KEY, '1')}>
      {children}
    </Link>
  )
}
