'use client'

import { Check } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useRef, useState } from 'react'

import { IdentityVerificationBanner, type IdentityStatus } from '@/components/sections/seller/IdentityVerificationBanner'
import { SignaturePad } from '@/components/sections/seller/SignaturePad'
import { useFootoovine } from '@/context/FootoovineContext'
import { saveSellerProfile, signSellerAgreement } from '@/lib/actions/sellerAgreement'

type Profile = { firstName: string; lastName: string; birthDate: string; phone: string; address: string }

interface SellerOnboardingProps {
  profile: Profile
  identityStatus: IdentityStatus | null
  steps: { profile: boolean; identity: boolean; agreement: boolean }
  agreement: { title: string; version: string; points: string[] }
  // The seller's signed PDF, once signed.
  contractUrl?: string
  // Latest birth date allowed (18 years ago), computed once on the server.
  maxBirthDate: string
}

const card = 'rounded-[24px] bg-white p-5'
const field =
  'mt-1.5 h-12 w-full rounded-[14px] border border-[#DCD6E3] bg-white px-3.5 text-[15px] text-[#1E1A24] focus:border-[#4B4163] focus:outline-none'
const button =
  'press mt-4 h-12 w-full cursor-pointer rounded-full bg-[#4B4163] text-[15px] font-medium text-white disabled:opacity-60'

function StepTitle({ n, done, id, children }: { n: number; done: boolean; id: string; children: React.ReactNode }) {
  return (
    <h2 id={id} className="flex items-center gap-3 text-[17px] font-semibold text-[#1E1A24]">
      <span
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[13px] ${
          done ? 'bg-[#4B4163] text-white' : 'border border-[#DCD6E3] text-[#4B4163]'
        }`}
      >
        {done ? <Check aria-label="Fait" className="h-4 w-4" /> : n}
      </span>
      {children}
    </h2>
  )
}

// The seller path before the first article: information, identity document, signed commitment.
export function SellerOnboarding({ profile, identityStatus, steps, agreement, contractUrl, maxBirthDate }: SellerOnboardingProps) {
  const router = useRouter()
  const { showToast } = useFootoovine()
  const [form, setForm] = useState(profile)
  const [editing, setEditing] = useState(!steps.profile)
  const [accepted, setAccepted] = useState(false)
  const [signedName, setSignedName] = useState('')
  const [signature, setSignature] = useState<string | null>(null)
  const [error, setError] = useState<{ step: 'profile' | 'agreement'; text: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const busyRef = useRef(false)

  const run = async (step: 'profile' | 'agreement', action: () => Promise<{ ok: boolean; error?: string }>, done: string) => {
    if (busyRef.current) return
    busyRef.current = true
    setBusy(true)
    setError(null)
    try {
      const res = await action()
      if (!res.ok) return setError({ step, text: res.error ?? 'Une erreur est survenue.' })
      showToast(done)
      if (step === 'profile') setEditing(false)
      router.refresh()
    } catch {
      setError({ step, text: 'Impossible d’enregistrer pour le moment. Réessaie.' })
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }

  const input = (key: keyof Profile, label: string, props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <div>
      <label htmlFor={`seller-${key}`} className="block text-[13px] font-medium">
        {label}
      </label>
      <input
        id={`seller-${key}`}
        required
        value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        className={field}
        {...props}
      />
    </div>
  )

  return (
    <div className="space-y-4">
      <section aria-labelledby="etape-infos" className={card}>
        <StepTitle n={1} done={steps.profile} id="etape-infos">
          Tes informations
        </StepTitle>
        {editing ? (
          <form
            className="mt-4 space-y-3"
            onSubmit={(e) => {
              e.preventDefault()
              run('profile', () => saveSellerProfile(form), 'Informations enregistrées.')
            }}
          >
            {profile.firstName && !profile.birthDate && (
              <p className="rounded-[14px] bg-[#FFF7E6] px-3.5 py-2.5 text-[13px] text-[#1E1A24]">
                Nouveau : ajoute ta date de naissance pour continuer à vendre.
              </p>
            )}
            {input('firstName', 'Prénom', { autoComplete: 'given-name' })}
            {input('lastName', 'Nom', { autoComplete: 'family-name' })}
            {input('birthDate', 'Date de naissance', { type: 'date', autoComplete: 'bday', max: maxBirthDate })}
            {input('phone', 'Numéro de téléphone', { type: 'tel', inputMode: 'tel', autoComplete: 'tel' })}
            {input('address', 'Adresse (quartier, rue, repère)', { autoComplete: 'street-address' })}
            {error?.step === 'profile' && (
              <p role="alert" className="text-[13px] text-[#B91C1C]">
                {error.text}
              </p>
            )}
            <button type="submit" disabled={busy} className={button}>
              {busy ? 'Enregistrement…' : 'Enregistrer'}
            </button>
          </form>
        ) : (
          <div className="mt-3 flex items-start justify-between gap-3 text-sm text-[#4F4957]">
            <p>
              {form.firstName} {form.lastName}
              <br />
              Date de naissance : {form.birthDate ? new Date(`${form.birthDate}T12:00:00Z`).toLocaleDateString('fr-FR', { timeZone: 'UTC' }) : '—'}
              <br />
              {form.phone}
              <br />
              {form.address}
            </p>
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="min-h-11 shrink-0 cursor-pointer text-[13px] text-[#4B4163] underline"
            >
              Modifier
            </button>
          </div>
        )}
      </section>

      <section aria-labelledby="etape-identite" className={card}>
        <StepTitle n={2} done={steps.identity} id="etape-identite">
          Ta photo d’identité
        </StepTitle>
        <div className="mt-4">
          <IdentityVerificationBanner status={identityStatus} />
        </div>
      </section>

      <section aria-labelledby="etape-engagement" className={card}>
        <StepTitle n={3} done={steps.agreement} id="etape-engagement">
          Ton engagement vendeur
        </StepTitle>
        <div className="mt-4 rounded-[18px] bg-[#F4F1F6] p-4">
          <p className="text-[13px] font-semibold text-[#1E1A24]">
            {agreement.title} <span className="font-normal text-[#6B6573]">(version {agreement.version})</span>
          </p>
          <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-[13px] leading-[19px] text-[#4F4957]">
            {agreement.points.map((p) => (
              <li key={p}>
                {/* Parts between ** are the key money terms. */}
                {p.split('**').map((part, i) => (i % 2 ? <strong key={i} className="font-semibold text-[#1E1A24]">{part}</strong> : part))}
              </li>
            ))}
          </ol>
        </div>
        {steps.agreement ? (
          <div className="mt-3 text-sm">
            <p className="text-[#15803D]">Signé. Ta copie en PDF t’a été envoyée par e-mail.</p>
            {contractUrl && (
              <a href={contractUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center text-[#4B4163] underline">
                Télécharger mon contrat (PDF)
              </a>
            )}
          </div>
        ) : !steps.profile || !steps.identity ? (
          <p className="mt-3 text-[13px] text-[#6B6573]">
            Complète d’abord tes informations et envoie ta photo d’identité pour signer.
          </p>
        ) : (
          <form
            className="mt-4 space-y-3"
            onSubmit={(e) => {
              e.preventDefault()
              if (!signature) return setError({ step: 'agreement', text: 'Dessine ta signature dans le cadre.' })
              run('agreement', () => signSellerAgreement({ accepted, signedName, signature }), 'Engagement signé.')
            }}
          >
            <label className="flex min-h-11 cursor-pointer items-start gap-3 text-sm text-[#1E1A24]">
              <input
                type="checkbox"
                required
                checked={accepted}
                onChange={(e) => setAccepted(e.target.checked)}
                className="mt-0.5 h-5 w-5 shrink-0 accent-[#4B4163]"
              />
              J’ai lu et j’accepte l’engagement vendeur et la politique de vente.
            </label>
            <div>
              <label htmlFor="seller-signature" className="block text-[13px] font-medium">
                Tape ton nom complet pour signer
              </label>
              <input
                id="seller-signature"
                required
                autoComplete="name"
                value={signedName}
                onChange={(e) => setSignedName(e.target.value)}
                className={field}
              />
            </div>
            <fieldset>
              <legend className="text-[13px] font-medium">Ta signature</legend>
              <SignaturePad name={signedName} onChange={setSignature} />
            </fieldset>
            {error?.step === 'agreement' && (
              <p role="alert" className="text-[13px] text-[#B91C1C]">
                {error.text}
              </p>
            )}
            <button type="submit" disabled={busy} className={button}>
              {busy ? 'Signature…' : 'Signer'}
            </button>
          </form>
        )}
      </section>
    </div>
  )
}
