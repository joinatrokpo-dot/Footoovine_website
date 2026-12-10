import { ForgotPasswordForm } from '@/components/sections/auth/PasswordForms'

export default async function MotDePasseOubliePage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string }>
}) {
  const { email } = await searchParams
  return <ForgotPasswordForm initialEmail={typeof email === 'string' ? email.slice(0, 200) : ''} />
}
