import type { Metadata } from 'next'

import { ForgotPasswordForm } from '@/components/sections/auth/PasswordForms'

export const metadata: Metadata = {
  title: 'Mot de passe oublié — Footoovine',
  description: 'Reçois un lien par e-mail pour réinitialiser ton mot de passe Footoovine.',
}

export default async function MotDePasseOubliePage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string }>
}) {
  const { email } = await searchParams
  return <ForgotPasswordForm initialEmail={typeof email === 'string' ? email.slice(0, 200) : ''} />
}
