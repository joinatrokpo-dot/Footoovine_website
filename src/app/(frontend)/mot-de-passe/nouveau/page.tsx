import { NewPasswordForm } from '@/components/sections/auth/PasswordForms'

export default async function NouveauMotDePassePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>
}) {
  const { token } = await searchParams
  return <NewPasswordForm token={typeof token === 'string' ? token : ''} />
}
