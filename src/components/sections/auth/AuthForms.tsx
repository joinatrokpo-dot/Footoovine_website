'use client'

import { Lock, Mail, Phone, User } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useRef, useState } from 'react'

import { Turnstile } from '@/components/ui/Turnstile'
import { useFootoovine } from '@/context/FootoovineContext'
import { login, register } from '@/lib/actions/auth'
import { safeNext } from '@/lib/safeNext'

function getAuthContextMessage(nextPath?: string): string | null {
  const safe = safeNext(nextPath, '')
  if (safe.startsWith('/article/')) {
    return 'Connecte-toi pour ajouter cet article à ton panier ou à tes coups de cœur.'
  }
  if (safe.startsWith('/panier')) {
    return 'Connecte-toi pour retrouver ton panier et finaliser ton achat.'
  }
  if (safe.startsWith('/favoris')) {
    return 'Connecte-toi pour retrouver tes coups de cœur.'
  }
  return null
}

export function LoginForm({ nextPath }: { nextPath?: string }) {
  const router = useRouter()
  const { showToast } = useFootoovine()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const submittingRef = useRef(false)

  const target = safeNext(nextPath)
  const contextMessage = getAuthContextMessage(nextPath)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (submittingRef.current) return
    submittingRef.current = true
    setError(null)
    setSubmitting(true)
    try {
      const res = await login({ email, password })
      if (!res.ok) {
        setError(res.error)
        return
      }
      showToast('Heureuse de te revoir !')
      router.push(target)
      router.refresh()
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  return (
    <section className="relative overflow-hidden py-10 sm:py-16">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-16 -left-16 h-64 w-64 rounded-full bg-[#EEEAF4]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-8 bottom-8 h-36 w-36 rounded-full bg-[#F2C4D2]"
      />

      <div className="relative z-10 mx-auto max-w-md px-4">
        <div className="rounded-[32px] border border-[#DCD6E3] bg-white p-7 shadow-[0_12px_32px_-16px_rgba(30,26,36,0.14)] sm:p-9 animate-ftv-enter">
          <p className="ftv-legende text-[#4B4163]">Compte unique</p>
          <h1 className="mt-2 ftv-titre-1 text-[#1E1A24]">Connexion</h1>
          <p className="mt-1.5 text-sm text-[#6B6573]">
            Un seul compte pour acheter et vendre sur Footoovine.
          </p>

          {contextMessage && (
            <div className="mt-4 rounded-2xl bg-[#EEEAF4] px-4 py-3 text-xs leading-relaxed font-semibold text-[#4B4163]">
              {contextMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-xs font-bold text-[#1E1A24]">
                Adresse e-mail
              </label>
              <div className="relative mt-1.5">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6B6573]" />
                <input
                  id="login-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? 'login-error' : undefined}
                  placeholder="toi@exemple.com"
                  className="h-12 w-full rounded-2xl border border-[#DCD6E3] pr-4 pl-10 text-sm text-[#1E1A24] focus:border-[#4B4163] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-password" className="block text-xs font-bold text-[#1E1A24]">
                Mot de passe
              </label>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6B6573]" />
                <input
                  id="login-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? 'login-error' : undefined}
                  placeholder="••••••••"
                  className="h-12 w-full rounded-2xl border border-[#DCD6E3] pr-4 pl-10 text-sm text-[#1E1A24] focus:border-[#4B4163] focus:outline-none"
                />
              </div>
            </div>

            <Link
              href="/mot-de-passe/oublie"
              className="-mt-1 inline-flex min-h-11 items-center text-xs font-semibold text-[#4B4163] hover:underline"
            >
              Mot de passe oublié ?
            </Link>

            {error && (
              <div
                id="login-error"
                role="alert"
                className="rounded-2xl bg-[#FEF2F2] px-4 py-3 text-xs font-semibold text-[#B91C1C]"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="h-12 w-full rounded-full bg-[#4B4163] text-[15px] font-bold text-white shadow-[0_12px_28px_-10px_rgba(75,65,99,0.42)] transition hover:bg-[#4B4163] cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Connexion…' : 'Se connecter'}
            </button>
          </form>

          <p className="mt-4 text-center text-sm text-[#6B6573]">
            Pas encore de compte ?{' '}
            <Link
              href={nextPath ? `/inscription?next=${encodeURIComponent(target)}` : '/inscription'}
              className="inline-flex min-h-11 items-center font-bold text-[#4B4163] hover:underline"
            >
              Créer un compte
            </Link>
          </p>
        </div>
      </div>
    </section>
  )
}

export function RegisterForm({
  nextPath,
  turnstileSiteKey,
}: {
  nextPath?: string
  turnstileSiteKey?: string
}) {
  const router = useRouter()
  const { showToast } = useFootoovine()
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const submittingRef = useRef(false)

  const target = safeNext(nextPath)
  const contextMessage = getAuthContextMessage(nextPath)
  const lowerErr = error?.toLowerCase() ?? ''
  const emailInvalid = Boolean(error && (lowerErr.includes('mail') || lowerErr.includes('compte')))
  const phoneInvalid = Boolean(error && (lowerErr.includes('téléphone') || lowerErr.includes('numéro')))
  const passwordInvalid = Boolean(error && lowerErr.includes('mot de passe'))

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (submittingRef.current) return
    submittingRef.current = true
    const formData = new FormData(e.currentTarget)
    const turnstileToken = String(formData.get('cf-turnstile-response') ?? '')
    setError(null)
    setSubmitting(true)
    try {
      const res = await register({
        firstName,
        lastName,
        email,
        phone,
        password,
        turnstileToken: turnstileToken || undefined,
      })
      if (!res.ok) {
        setError(res.error)
        window.turnstile?.reset()
        return
      }
      showToast('Bienvenue sur Footoovine !')
      router.push(target)
      router.refresh()
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  return (
    <section className="relative overflow-hidden py-10 sm:py-14">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-16 -right-16 h-64 w-64 rounded-full bg-[#EEEAF4]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-8 left-8 h-36 w-36 rounded-full bg-[#F2C4D2]"
      />

      <div className="relative z-10 mx-auto max-w-md px-4">
        <div className="rounded-[32px] border border-[#DCD6E3] bg-white p-7 shadow-[0_12px_32px_-16px_rgba(30,26,36,0.14)] sm:p-9 animate-ftv-enter">
          <p className="ftv-legende text-[#4B4163]">Compte unique</p>
          <h1 className="mt-2 ftv-titre-1 text-[#1E1A24]">Créer mon compte</h1>
          <p className="mt-1.5 text-sm text-[#6B6573]">
            Rejoins Footoovine pour chiner et vider ton dressing en toute confiance.
          </p>

          {contextMessage && (
            <div className="mt-4 rounded-2xl bg-[#EEEAF4] px-4 py-3 text-xs leading-relaxed text-[#4B4163]">
              <p className="font-semibold">{contextMessage}</p>
              <p className="mt-0.5 text-[#1E1A24]">Pas encore de compte ? Il ne faut qu’une minute.</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="reg-firstname" className="block text-xs font-bold text-[#1E1A24]">
                  Prénom
                </label>
                <div className="relative mt-1.5">
                  <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6B6573]" />
                  <input
                    id="reg-firstname"
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="Awa"
                    className="h-12 w-full rounded-2xl border border-[#DCD6E3] pr-3 pl-10 text-sm text-[#1E1A24] focus:border-[#4B4163] focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="reg-lastname" className="block text-xs font-bold text-[#1E1A24]">
                  Nom
                </label>
                <input
                  id="reg-lastname"
                  type="text"
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Dossou"
                  className="mt-1.5 h-12 w-full rounded-2xl border border-[#DCD6E3] px-3.5 text-sm text-[#1E1A24] focus:border-[#4B4163] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="reg-email" className="block text-xs font-bold text-[#1E1A24]">
                Adresse e-mail
              </label>
              <div className="relative mt-1.5">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6B6573]" />
                <input
                  id="reg-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  aria-invalid={emailInvalid}
                  aria-describedby={emailInvalid ? 'reg-error' : undefined}
                  placeholder="awa@exemple.com"
                  className="h-12 w-full rounded-2xl border border-[#DCD6E3] pr-4 pl-10 text-sm text-[#1E1A24] focus:border-[#4B4163] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="reg-phone" className="block text-xs font-bold text-[#1E1A24]">
                Téléphone
              </label>
              <div className="relative mt-1.5">
                <Phone className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6B6573]" />
                <input
                  id="reg-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  aria-invalid={phoneInvalid}
                  aria-describedby={phoneInvalid ? 'reg-error' : undefined}
                  placeholder="+229 97 00 00 00"
                  className="h-12 w-full rounded-2xl border border-[#DCD6E3] pr-4 pl-10 text-sm text-[#1E1A24] focus:border-[#4B4163] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="reg-password" className="block text-xs font-bold text-[#1E1A24]">
                Mot de passe (8 caractères minimum)
              </label>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6B6573]" />
                <input
                  id="reg-password"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-invalid={passwordInvalid}
                  aria-describedby={passwordInvalid ? 'reg-error' : undefined}
                  placeholder="••••••••"
                  className="h-12 w-full rounded-2xl border border-[#DCD6E3] pr-4 pl-10 text-sm text-[#1E1A24] focus:border-[#4B4163] focus:outline-none"
                />
              </div>
            </div>

            {error && (
              <div
                id="reg-error"
                role="alert"
                className="rounded-2xl bg-[#FEF2F2] px-4 py-3 text-xs font-semibold text-[#B91C1C]"
              >
                {error}
              </div>
            )}

            <Turnstile siteKey={turnstileSiteKey} />

            <button
              type="submit"
              disabled={submitting}
              className="h-12 w-full rounded-full bg-[#4B4163] text-[15px] font-bold text-white shadow-[0_12px_28px_-10px_rgba(75,65,99,0.42)] transition hover:bg-[#4B4163] cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Création…' : 'Créer mon compte'}
            </button>
          </form>

          <p className="mt-4 text-center text-sm text-[#6B6573]">
            Déjà inscrite ?{' '}
            <Link
              href={nextPath ? `/connexion?next=${encodeURIComponent(target)}` : '/connexion'}
              className="inline-flex min-h-11 items-center font-bold text-[#4B4163] hover:underline"
            >
              Se connecter
            </Link>
          </p>
        </div>
      </div>
    </section>
  )
}
