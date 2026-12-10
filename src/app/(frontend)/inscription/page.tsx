import { redirect } from 'next/navigation'

import { RegisterForm } from '@/components/sections/auth/AuthForms'
import { getCurrentUser } from '@/lib/payload'
import { safeNext } from '@/lib/safeNext'

export const dynamic = 'force-dynamic'

export default async function InscriptionPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>
}) {
  const { next } = await searchParams
  const user = await getCurrentUser()
  if (user) {
    redirect(safeNext(next, '/compte/acheteur'))
  }
  const turnstileSiteKey = process.env.TURNSTILE_SITE_KEY ?? ''
  return <RegisterForm nextPath={next} turnstileSiteKey={turnstileSiteKey} />
}
