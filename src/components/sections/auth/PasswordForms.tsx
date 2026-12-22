'use client'

import { Mail } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useRef, useState, type ReactNode } from 'react'

import { PasswordField } from '@/components/ui/PasswordField'
import { useFootoovine } from '@/context/FootoovineContext'
import { requestPasswordReset, resetPassword } from '@/lib/actions/auth'

const input =
  'h-12 w-full rounded-2xl border border-[#DCD6E3] pr-4 pl-10 text-sm text-[#1E1A24] focus:border-[#4B4163] focus:outline-none'
const submit =
  'press h-12 w-full cursor-pointer rounded-full bg-[#4B4163] text-[15px] font-bold text-white disabled:opacity-60'

function Card({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return (
    <section className="mx-auto max-w-md px-4 py-10">
      <div className="rounded-[32px] border border-[#DCD6E3] bg-white p-7">
        <p className="ftv-legende text-[#4B4163]">Mot de passe</p>
        <h1 className="mt-2 ftv-titre-1 text-[#1E1A24]">{title}</h1>
        <p className="mt-1.5 text-sm text-[#6B6573]">{intro}</p>
        {children}
      </div>
    </section>
  )
}

export function ForgotPasswordForm({ initialEmail = '' }: { initialEmail?: string }) {
  const [email, setEmail] = useState(initialEmail)
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const busyRef = useRef(false)

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (busyRef.current) return
    busyRef.current = true
    setBusy(true)
    setError(null)
    try {
      const res = await requestPasswordReset({ email })
      if (!res.ok) return setError(res.error)
      setSent(true)
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }

  return (
    <Card
      title="Choisir un mot de passe"
      intro="Indique ton e-mail : tu reçois un lien valable 1 heure."
    >
      {sent ? (
        <p role="status" className="mt-6 rounded-2xl bg-[#EEEAF4] px-4 py-3 text-sm text-[#1E1A24]">
          Si un compte existe pour <strong>{email}</strong>, le lien vient de partir. Regarde aussi
          dans les spams.
        </p>
      ) : (
        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="forgot-email" className="block text-xs font-bold text-[#1E1A24]">
              Adresse e-mail
            </label>
            <div className="relative mt-1.5">
              <Mail
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6B6573]"
              />
              <input
                id="forgot-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'forgot-error' : undefined}
                className={input}
              />
            </div>
          </div>
          {error && (
            <p
              id="forgot-error"
              role="alert"
              className="rounded-2xl bg-[#FEF2F2] px-4 py-3 text-xs font-semibold text-[#B91C1C]"
            >
              {error}
            </p>
          )}
          <button type="submit" disabled={busy} className={submit}>
            {busy ? 'Envoi…' : 'Recevoir le lien'}
          </button>
        </form>
      )}
      <p className="mt-4 text-center text-sm">
        <Link
          href="/connexion"
          className="inline-flex min-h-11 items-center font-bold text-[#4B4163] hover:underline"
        >
          Retour à la connexion
        </Link>
      </p>
    </Card>
  )
}

export function NewPasswordForm({ token }: { token: string }) {
  const router = useRouter()
  const { showToast } = useFootoovine()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [mismatch, setMismatch] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const busyRef = useRef(false)

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (busyRef.current) return
    setMismatch(password !== confirm)
    if (password !== confirm) return
    busyRef.current = true
    setBusy(true)
    setError(null)
    try {
      const res = await resetPassword({ token, password })
      if (!res.ok) return setError(res.error)
      showToast('Mot de passe enregistré, tu es connecté(e).')
      router.push('/compte/acheteur')
      router.refresh()
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }

  return (
    <Card
      title="Nouveau mot de passe"
      intro="8 caractères minimum. Tu seras connecté(e) juste après."
    >
      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        <PasswordField
          id="new-password"
          label="Mot de passe"
          required
          minLength={8}
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'new-password-error' : undefined}
        />
        <PasswordField
          id="new-password-confirm"
          label="Confirme le mot de passe"
          required
          minLength={8}
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          aria-invalid={mismatch}
          aria-describedby={mismatch ? 'new-password-mismatch' : undefined}
        />
        {mismatch && (
          <p id="new-password-mismatch" role="alert" className="rounded-2xl bg-[#FEF2F2] px-4 py-3 text-xs font-semibold text-[#B91C1C]">
            Les deux mots de passe ne sont pas identiques.
          </p>
        )}
        {error && (
          <p
            id="new-password-error"
            role="alert"
            className="rounded-2xl bg-[#FEF2F2] px-4 py-3 text-xs font-semibold text-[#B91C1C]"
          >
            {error}{' '}
            <Link href="/mot-de-passe/oublie" className="underline">
              Refaire une demande
            </Link>
          </p>
        )}
        <button type="submit" disabled={busy} className={submit}>
          {busy ? 'Enregistrement…' : 'Enregistrer'}
        </button>
      </form>
    </Card>
  )
}
