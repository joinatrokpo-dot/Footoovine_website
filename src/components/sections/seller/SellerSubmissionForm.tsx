'use client'

import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { useEffect, useMemo, useRef, useState } from 'react'

import {
  MAX_ARTICLE_PHOTOS,
  shrinkPhoto,
  validateArticlePhotos,
} from '@/components/sections/seller/photoValidation'
import { useFootoovine } from '@/context/FootoovineContext'
import { submitArticle } from '@/lib/actions/seller'
import {
  ARTICLE_AUDIENCES,
  calculateCommissionSplit,
  formatFcfa,
  type ArticleAudience,
  type ArticleCondition,
} from '@/lib/prototype-data'

interface SellerSubmissionFormProps {
  categories: { name: string; hasSize: boolean }[]
  commissionRate: number
  onSuccess?: () => void
  onCancel?: () => void
  redirectToOnSuccess?: string
}

export function SellerSubmissionForm({
  categories,
  commissionRate,
  onSuccess,
  onCancel,
  redirectToOnSuccess,
}: SellerSubmissionFormProps) {
  const router = useRouter()
  const { showToast } = useFootoovine()

  const defaultCategory = categories[0]?.name ?? 'Vêtements'
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState(defaultCategory)
  const [price, setPrice] = useState('5000')
  const [condition, setCondition] = useState<ArticleCondition>('Seconde vie')
  const [audience, setAudience] = useState<ArticleAudience | ''>('')
  const [size, setSize] = useState('')
  const [description, setDescription] = useState('')
  const [photos, setPhotos] = useState<File[]>([])
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const submittingRef = useRef(false)

  const lowerErr = submitError?.toLowerCase() ?? ''
  const titleInvalid = Boolean(submitError && lowerErr.includes('titre'))
  const priceInvalid = Boolean(submitError && lowerErr.includes('prix'))
  const sizeInvalid = Boolean(submitError && lowerErr.includes('taille'))
  const photosInvalid = Boolean(submitError && lowerErr.includes('photo'))

  const numericPrice = Math.max(0, Number(price) || 0)
  const split = calculateCommissionSplit(numericPrice, commissionRate)
  const selectedCategory = categories.find((c) => c.name === category)

  const previews = useMemo(() => photos.map((f) => URL.createObjectURL(f)), [photos])
  useEffect(() => () => previews.forEach((u) => URL.revokeObjectURL(u)), [previews])

  const handlePhotoSelection = (e: React.ChangeEvent<HTMLInputElement>) => {
    const incoming = Array.from(e.target.files ?? [])
    e.target.value = ''
    if (incoming.length === 0) return

    const next = [...photos, ...incoming]
    const error = validateArticlePhotos(next)
    if (error) {
      setSubmitError(error)
      return
    }
    setSubmitError(null)
    setPhotos(next)
  }

  const removePhotoAt = (idxToRemove: number) => {
    setPhotos((prev) => prev.filter((_, idx) => idx !== idxToRemove))
    setSubmitError(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (submittingRef.current) return

    const photoError = validateArticlePhotos(photos, { required: true })
    if (photoError) {
      setSubmitError(photoError)
      return
    }

    submittingRef.current = true
    setSubmitError(null)
    setSubmitting(true)
    try {
      const formData = new FormData()
      formData.set('title', title.trim())
      formData.set('category', category)
      formData.set('priceFcfa', String(numericPrice))
      formData.set('condition', condition)
      formData.set('audience', audience)
      if (size.trim()) formData.set('size', size.trim())
      formData.set('description', description.trim())
      for (const file of await Promise.all(photos.map((f) => shrinkPhoto(f)))) formData.append('photos', file)

      const res = await submitArticle(formData)

      if (!res.ok) {
        setSubmitError(res.error)
        return
      }

      setTitle('')
      setPrice('5000')
      setSize('')
      setDescription('')
      setAudience('')
      setPhotos([])
      showToast('Article soumis à Footoovine pour validation.')
      onSuccess?.()
      if (redirectToOnSuccess) {
        router.push(redirectToOnSuccess)
      }
      router.refresh()
    } catch {
      setSubmitError('Impossible d’envoyer l’article pour le moment.')
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  const pill = (on: boolean) =>
    `press h-11 cursor-pointer rounded-full border px-3.5 text-[13px] font-medium ${
      on ? 'border-[#4B4163] bg-[#4B4163] text-white' : 'border-[#DCD6E3] bg-white text-[#1E1A24]'
    }`

  // Vendre of the lavender prototype (design/lavande/Vendre.dc.html).
  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div>
        <div className="flex flex-wrap gap-2.5">
          {previews.map((src, idx) => (
            <div key={src} className="relative h-[100px] w-[100px] overflow-hidden rounded-2xl bg-[#EEEAF4]">
              <Image src={src} alt={`Photo ${idx + 1} de l’article`} fill unoptimized sizes="100px" className="object-cover" />
              <button
                type="button"
                onClick={() => removePhotoAt(idx)}
                aria-label={`Retirer la photo ${idx + 1}`}
                className="press absolute top-0.5 right-0.5 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-white/92"
              >
                <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>
            </div>
          ))}
          {photos.length < MAX_ARTICLE_PHOTOS && (
            <label
              htmlFor="sell-photos"
              className="press flex h-[100px] w-[100px] cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border-[1.5px] border-dashed border-[#9A91A6] bg-white text-xs text-[#4B4163]"
            >
              <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <path d="M12 5v14M5 12h14" />
              </svg>
              Ajouter
            </label>
          )}
          <input id="sell-photos" name="photos" type="file" accept="image/*" multiple aria-invalid={photosInvalid} aria-describedby={photosInvalid ? 'sell-submit-error' : undefined} className="sr-only" onChange={handlePhotoSelection} />
        </div>
        <p className="mt-2 text-xs leading-4 text-[#6B6573]">
          {photos.length} / {MAX_ARTICLE_PHOTOS} photos · 10 Mo max chacune
        </p>
      </div>

      <div>
        <label htmlFor="sell-title" className="block text-[13px] leading-[18px] font-medium">Nom de l’article</label>
        <input id="sell-title" name="title" type="text" required value={title} onChange={(e) => setTitle(e.target.value)} aria-invalid={titleInvalid} aria-describedby={titleInvalid ? 'sell-submit-error' : undefined} placeholder="Ex. Jupe plissée marron" className="mt-1.5 h-12 w-full rounded-[14px] border border-[#DCD6E3] bg-white px-3.5 text-[15px] focus:border-[#4B4163] focus:outline-none" />
      </div>

      <fieldset>
        <legend className="block text-[13px] leading-[18px] font-medium">Catégorie</legend>
        <div className="mt-1.5 flex flex-wrap gap-2">
          {categories.map((c) => (
            <button key={c.name} type="button" aria-pressed={category === c.name} onClick={() => setCategory(c.name)} className={pill(category === c.name)}>
              {c.name}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="block text-[13px] leading-[18px] font-medium">
          Pour qui ?{!selectedCategory?.hasSize && <span className="font-normal text-[#6B6573]"> (facultatif)</span>}
        </legend>
        <div className="mt-1.5 grid grid-cols-4 gap-2">
          {ARTICLE_AUDIENCES.map((who) => (
            <button
              key={who}
              type="button"
              aria-pressed={audience === who}
              onClick={() => setAudience(audience === who ? '' : who)}
              className={`${pill(audience === who)} px-0`}
            >
              {who}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="block text-[13px] leading-[18px] font-medium">État</legend>
        <div className="mt-1.5 grid grid-cols-2 gap-2">
          {(['Neuf', 'Seconde vie'] as const).map((k) => (
            <button key={k} type="button" aria-pressed={condition === k} onClick={() => setCondition(k)} className={pill(condition === k)}>
              {k}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="flex gap-3">
        <div className="flex-1">
          <label htmlFor="sell-price" className="block text-[13px] leading-[18px] font-medium">Prix (FCFA)</label>
          <input id="sell-price" name="priceFcfa" type="number" inputMode="numeric" min={100} step={100} required value={price} onChange={(e) => setPrice(e.target.value)} aria-invalid={priceInvalid} aria-describedby={priceInvalid ? 'sell-submit-error' : undefined} className="mt-1.5 h-12 w-full rounded-[14px] border border-[#DCD6E3] bg-white px-3.5 text-[15px] focus:border-[#4B4163] focus:outline-none" />
        </div>
        {selectedCategory?.hasSize !== false && (
          <div className="w-[120px]">
            <label htmlFor="sell-size" className="block text-[13px] leading-[18px] font-medium">Taille</label>
            <input id="sell-size" name="size" type="text" value={size} onChange={(e) => setSize(e.target.value)} aria-invalid={sizeInvalid} aria-describedby={sizeInvalid ? 'sell-submit-error' : undefined} placeholder="M, 39…" className="mt-1.5 h-12 w-full rounded-[14px] border border-[#DCD6E3] bg-white px-3.5 text-[15px] focus:border-[#4B4163] focus:outline-none" />
          </div>
        )}
      </div>

      <div className="flex items-baseline justify-between gap-3 rounded-2xl bg-[#EEEAF4] px-3.5 py-3">
        <span className="text-sm leading-5">
          Tu reçois <strong className="font-semibold">{formatFcfa(split.sellerShareFcfa)}</strong>
        </span>
        <span className="text-xs leading-4 text-[#6B6573]">
          Commission {commissionRate} % · {formatFcfa(split.commissionFcfa)}
        </span>
      </div>

      <div>
        <label htmlFor="sell-desc" className="block text-[13px] leading-[18px] font-medium">
          Description <span className="font-normal text-[#6B6573]">(facultatif)</span>
        </label>
        <textarea
          id="sell-desc"
          name="description"
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Matière, coupe, défaut éventuel…"
          className="mt-1.5 h-[88px] w-full resize-none rounded-[14px] border border-[#DCD6E3] bg-white px-3.5 py-3 text-[15px] focus:border-[#4B4163] focus:outline-none"
        />
      </div>

      {submitError && (
        <div id="sell-submit-error" role="alert" className="rounded-2xl bg-[#FEF2F2] px-4 py-3 text-[13px] font-medium text-[#B91C1C]">
          {submitError}
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="press mt-1 h-[52px] cursor-pointer rounded-full bg-[#4B4163] text-[15px] font-medium text-white disabled:opacity-60"
      >
        {submitting ? 'Envoi…' : 'Soumettre pour validation'}
      </button>
      <p className="text-center text-xs leading-[17px] text-[#6B6573]">
        L’équipe vérifie ton article avant sa mise en ligne.
      </p>
      {onCancel && (
        <button type="button" onClick={onCancel} className="min-h-11 cursor-pointer text-[13px] text-[#6B6573] underline">
          Fermer
        </button>
      )}
    </form>
  )
}
