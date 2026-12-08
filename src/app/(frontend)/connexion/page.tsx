import { redirect } from 'next/navigation'

import { LoginForm } from '@/components/sections/auth/AuthForms'
import { getCurrentUser } from '@/lib/payload'

export const dynamic = 'force-dynamic'

export default async function ConnexionPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>
}) {
  const { next } = await searchParams
  const user = await getCurrentUser()
  if (user) {
    const safe = next && next.startsWith('/') && !next.startsWith('//') ? next : '/compte/acheteur'
    redirect(safe)
  }
  return <LoginForm nextPath={next} />
}
