import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { LoginForm } from '@/components/sections/auth/AuthForms'
import { getCurrentUser } from '@/lib/payload'
import { safeNext } from '@/lib/safeNext'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Connexion — Footoovine',
  description: 'Connecte-toi à ton compte unique pour acheter et vendre sur Footoovine.',
}

export default async function ConnexionPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>
}) {
  const { next } = await searchParams
  const user = await getCurrentUser()
  if (user) {
    redirect(safeNext(next, '/compte/acheteur'))
  }
  return <LoginForm nextPath={next} />
}
