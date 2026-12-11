import type { Metadata } from 'next'

import { NewPasswordForm } from '@/components/sections/auth/PasswordForms'

export const metadata: Metadata = {
  title: 'Nouveau mot de passe — Footoovine',
  description: 'Choisis un nouveau mot de passe pour accéder à ton compte Footoovine.',
}

export default async function NouveauMotDePassePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>
}) {
  const { token } = await searchParams
  return <NewPasswordForm token={typeof token === 'string' ? token : ''} />
}
