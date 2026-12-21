'use client'

import { CheckCircle2, Clock, FileText, ShieldAlert, Upload } from 'lucide-react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useEffect, useId, useMemo, useRef, useState } from 'react'

import { MAX_ARTICLE_PHOTO_BYTES, shrinkPhoto } from '@/components/sections/seller/photoValidation'
import { useFootoovine } from '@/context/FootoovineContext'
import { submitIdentity } from '@/lib/actions/identity'

// Same limit as lib/identity.ts (server): a PDF is not shrunk and must fit the upload limit.
const MAX_PDF_BYTES = 3.5 * 1024 * 1024

export type IdentityStatus = 'à fournir' | 'à vérifier' | 'vérifiée' | 'refusée'

interface IdentityVerificationBannerProps {
  status?: IdentityStatus | null
}

export function IdentityVerificationBanner({ status }: IdentityVerificationBannerProps) {
  const router = useRouter()
  const { showToast } = useFootoovine()
  const inputId = useId()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const submittingRef = useRef(false)

  const effectiveStatus: IdentityStatus = status ?? 'à fournir'

  const isPdf = selectedFile?.type === 'application/pdf'
  const previewUrl = useMemo(
    () => (selectedFile && selectedFile.type !== 'application/pdf' ? URL.createObjectURL(selectedFile) : null),
    [selectedFile],
  )

  useEffect(() => {
    if (!previewUrl) return
    return () => URL.revokeObjectURL(previewUrl)
  }, [previewUrl])

  if (effectiveStatus === 'vérifiée') {
    return (
      <div className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF3] px-3.5 py-1.5 text-xs font-medium text-[#15803D]">
        <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
        <span>Identité vérifiée</span>
      </div>
    )
  }

  if (effectiveStatus === 'à vérifier') {
    return (
      <section
        aria-label="Vérification d’identité"
        className="flex items-start gap-3 rounded-[24px] border border-[#DCD6E3] bg-[#FFF7E6] p-4 text-[#1E1A24]"
      >
        <Clock aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-[#B45309]" />
        <p className="text-[13px] leading-[19px]">
          Ta pièce d’identité est en cours de vérification. Tes articles pourront être publiés dès
          qu’elle est validée.
        </p>
      </section>
    )
  }

  const isRefused = effectiveStatus === 'refusée'

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null
    e.target.value = ''
    if (!file) return
    if (file.type && !file.type.startsWith('image/') && file.type !== 'application/pdf') {
      setError('Envoie une photo (JPEG, PNG, WebP ou HEIC) ou un fichier PDF.')
      return
    }
    if (file.type === 'application/pdf' && file.size > MAX_PDF_BYTES) {
      setError('Le fichier PDF doit faire moins de 3,5 Mo. Envoie plutôt une photo.')
      return
    }
    setError(null)
    setSelectedFile(file)
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!selectedFile || submittingRef.current) return

    submittingRef.current = true
    setError(null)
    setSubmitting(true)
    try {
      // A PDF is sent as it is; a photo is shrunk to fit the upload limit.
      const shrunk = selectedFile.type === 'application/pdf' ? selectedFile : await shrinkPhoto(selectedFile)
      if (shrunk.size > MAX_ARTICLE_PHOTO_BYTES) {
        setError('La photo doit faire moins de 10 Mo.')
        return
      }
      const formData = new FormData()
      formData.set('document', shrunk)
      const res = await submitIdentity(formData)
      if (!res.ok) {
        setError(res.error)
        return
      }
      setSelectedFile(null)
      showToast('Pièce d’identité envoyée.')
      router.refresh()
    } catch {
      setError('Impossible d’envoyer la pièce d’identité pour le moment.')
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  return (
    <section
      aria-label="Vérification d’identité"
      className={`rounded-[24px] border p-5 ${
        isRefused
          ? 'border-[#F2C4D2] bg-[#FEF2F2]'
          : 'border-[#DCD6E3] bg-white'
      }`}
    >
      <div className="flex items-start gap-3">
        <ShieldAlert
          aria-hidden="true"
          className={`mt-0.5 h-5 w-5 shrink-0 ${isRefused ? 'text-[#B91C1C]' : 'text-[#4B4163]'}`}
        />
        <div className="min-w-0 flex-1 space-y-2">
          <p className="text-[13px] leading-[19px] text-[#1E1A24]">
            {isRefused
              ? 'Ta pièce d’identité n’a pas pu être validée. Envoie une nouvelle photo ou un nouveau PDF, net et lisible.'
              : 'Pour que tes articles soient publiés, envoie ta pièce d’identité (CNI, passeport ou permis), en photo ou en PDF. Elle reste privée : seule l’équipe Footoovine la voit.'}
          </p>
          <p className="text-xs text-[#6B6573]">
            Photo (appareil ou galerie) ou fichier PDF. Nette, les 4 coins visibles, sans reflet.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-4 space-y-3">
        <label htmlFor={inputId} className="sr-only">
          Photo ou fichier PDF de ta pièce d’identité
        </label>
        <input
          ref={fileInputRef}
          id={inputId}
          name="document"
          type="file"
          accept="image/*,application/pdf"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${inputId}-error` : undefined}
          className="sr-only"
          onChange={handleFileChange}
        />

        {selectedFile ? (
          <div className="space-y-3">
            {isPdf ? (
              <div className="flex items-center gap-3 rounded-[18px] border border-[#DCD6E3] bg-[#F4F1F6] p-4">
                <FileText aria-hidden="true" className="h-8 w-8 shrink-0 text-[#4B4163]" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-[#1E1A24]">{selectedFile.name}</p>
                  <p className="text-xs text-[#6B6573]">Fichier PDF · {(selectedFile.size / 1024 / 1024).toFixed(1)} Mo</p>
                </div>
              </div>
            ) : previewUrl && (
            <div className="relative h-44 w-full overflow-hidden rounded-[18px] border border-[#DCD6E3] bg-[#F4F1F6]">
              <Image
                src={previewUrl}
                alt="Aperçu de ta pièce d’identité"
                fill
                unoptimized
                sizes="(max-width: 430px) 100vw, 390px"
                className="object-contain p-2"
              />
            </div>
            )}

            {error && (
              <p id={`${inputId}-error`} role="alert" className="text-[13px] font-medium text-[#B91C1C]">
                {error}
              </p>
            )}

            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={submitting}
                className="press inline-flex h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#4B4163] px-4 text-sm font-medium text-white disabled:opacity-60"
              >
                <Upload aria-hidden="true" className="h-4 w-4" />
                {submitting ? 'Envoi…' : 'Confirmer et envoyer'}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => fileInputRef.current?.click()}
                className="press h-11 cursor-pointer rounded-full border border-[#DCD6E3] bg-white px-4 text-sm font-medium text-[#1E1A24] disabled:opacity-60"
              >
                Changer
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => {
                  setSelectedFile(null)
                  setError(null)
                }}
                className="h-11 cursor-pointer rounded-full px-3 text-sm text-[#6B6573]"
              >
                Annuler
              </button>
            </div>
          </div>
        ) : (
          <>
            {error && (
              <p id={`${inputId}-error`} role="alert" className="text-[13px] font-medium text-[#B91C1C]">
                {error}
              </p>
            )}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="press flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#4B4163] px-5 text-sm font-medium text-white"
            >
              <Upload aria-hidden="true" className="h-4 w-4" />
              Envoyer ma pièce d’identité
            </button>
          </>
        )}
      </form>
    </section>
  )
}
