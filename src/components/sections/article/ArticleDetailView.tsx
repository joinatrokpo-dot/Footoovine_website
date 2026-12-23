'use client'

import { Copy, Flag, MessageCircle } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

import { ArticleCard, HeartIcon } from '@/components/sections/home/ArticleCard'
import { useFootoovine } from '@/context/FootoovineContext'
import { PhotoViewer } from '@/components/sections/article/PhotoViewer'
import { reportSeller } from '@/lib/actions/reportSeller'
import { formatFcfa, type CatalogArticle } from '@/lib/prototype-data'

export function ArticleDetailView({
  article,
  photos,
  isOwnArticle = false,
  similarArticles = [],
}: {
  article: CatalogArticle
  photos?: string[]
  isOwnArticle?: boolean
  similarArticles?: CatalogArticle[]
}) {
  const router = useRouter()
  const { user, favorites, toggleFavorite, addToCart, cartItems, showToast } = useFootoovine()
  const inCart = Boolean(user) && cartItems.some((c) => c.id === article.id)
  const isFav = favorites.includes(article.id)
  const canReport = Boolean(user && !isOwnArticle)

  const gallery = (photos?.length ? photos : article.photos?.length ? article.photos : [article.image]).filter(Boolean)
  const fallbackImg = '/images/articles/chemise-bleue.jpg'
  const images = gallery.length > 0 ? gallery : [fallbackImg]
  const [activePhotoIndex, setActivePhotoIndex] = useState(0)
  const activeSrc = images[activePhotoIndex] ?? images[0]
  const [viewerOpen, setViewerOpen] = useState(false)

  const [shareOpen, setShareOpen] = useState(false)
  const [shareUrl, setShareUrl] = useState('')
  const [heartPop, setHeartPop] = useState(false)
  const shareContainerRef = useRef<HTMLDivElement>(null)
  const shareButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!shareOpen) return
    const onPointerDown = (e: MouseEvent) => {
      if (shareContainerRef.current && !shareContainerRef.current.contains(e.target as Node)) {
        setShareOpen(false)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShareOpen(false)
        shareButtonRef.current?.focus()
      }
    }
    window.addEventListener('mousedown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('mousedown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [shareOpen])

  const addThen = (go: boolean) => {
    if (!inCart && !addToCart(article)) return
    if (go) router.push('/panier')
  }

  const handleShareClick = async () => {
    const url = window.location.href
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: article.title, url })
        return
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return
      }
    }
    setShareUrl(url)
    setShareOpen((prev) => !prev)
  }

  const handleCopyLink = async () => {
    const url = shareUrl || window.location.href
    if (!navigator.clipboard?.writeText) return
    try {
      await navigator.clipboard.writeText(url)
      showToast('Lien copié')
      setShareOpen(false)
      shareButtonRef.current?.focus()
    } catch {
      // Only show "Lien copié" when the copy succeeded.
    }
  }

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(`${article.title} — ${shareUrl}`)}`

  const chips = [
    article.size && `Taille ${article.size}`,
    [article.category, article.audience].filter(Boolean).join(' · '),
    article.condition,
  ].filter(Boolean) as string[]

  const [reportOpen, setReportOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [details, setDetails] = useState('')
  const [reportStatus, setReportStatus] = useState<{ ok: boolean; text: string } | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const submittingRef = useRef(false)

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!reason.trim() || submittingRef.current) return
    submittingRef.current = true
    setReportStatus(null)
    setSubmitting(true)
    try {
      const res = await reportSeller({
        articleId: article.id,
        reason: reason.trim(),
        details: details.trim() || undefined,
      })
      if (res.ok) {
        setReportStatus({
          ok: true,
          text: 'Merci, ton signalement a été transmis à l’équipe Footoovine.',
        })
        setReason('')
        setDetails('')
      } else {
        setReportStatus({ ok: false, text: res.error })
      }
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  // Fiche of the lavender prototype (design/lavande/Fiche.dc.html): full-bleed photo, round thumbs, white sheet.
  return (
    <>
      <div className="relative mx-auto max-w-lg bg-[#F4F1F6] md:my-6 md:overflow-hidden md:rounded-[32px] md:shadow-[0_12px_32px_-16px_rgba(30,26,36,0.14)]">
        <button
          type="button"
          onClick={() => setViewerOpen(true)}
          aria-label="Agrandir la photo"
          className="relative block h-[500px] w-full cursor-zoom-in bg-[#EEEAF4]"
        >
          <Image
            src={activeSrc}
            alt={`${article.title}, photo ${activePhotoIndex + 1} sur ${images.length}`}
            fill
            priority
            sizes="430px"
            className="object-cover"
          />
        </button>
        {viewerOpen && (
          <PhotoViewer
            images={images}
            title={article.title}
            startIndex={activePhotoIndex}
            onClose={(i) => {
              setActivePhotoIndex(i)
              setViewerOpen(false)
            }}
          />
        )}

        <div className="absolute top-[52px] right-5 left-5 flex justify-between">
          <Link
            href="/"
            aria-label="Retour"
            className="press flex h-11 w-11 items-center justify-center rounded-full bg-white/92 text-[#1E1A24]"
          >
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="m15 5-7 7 7 7" />
            </svg>
          </Link>
          <div className="flex gap-2.5">
            <div ref={shareContainerRef} className="relative">
              <button
                ref={shareButtonRef}
                type="button"
                onClick={handleShareClick}
                aria-label="Partager"
                aria-expanded={shareOpen}
                aria-haspopup="menu"
                className="press flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-white/92 text-[#1E1A24]"
              >
                <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 15V4" />
                  <path d="m8 8 4-4 4 4" />
                  <path d="M5 13v6h14v-6" />
                </svg>
              </button>

              {shareOpen && (
                <div
                  role="menu"
                  aria-label="Options de partage"
                  className="absolute top-full right-0 z-30 mt-2 w-60 rounded-[20px] border border-[#DCD6E3] bg-white p-1.5 shadow-[0_16px_40px_-16px_rgba(30,26,36,0.28)] animate-ftv-enter"
                >
                  <a
                    role="menuitem"
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setShareOpen(false)}
                    className="press flex min-h-11 items-center gap-2.5 rounded-[14px] px-3.5 text-sm font-semibold text-[#1E1A24] transition hover:bg-[#EEEAF4]"
                  >
                    <MessageCircle aria-hidden="true" className="h-4 w-4 text-[#4B4163]" />
                    <span>Envoyer sur WhatsApp</span>
                  </a>
                  <button
                    role="menuitem"
                    type="button"
                    onClick={handleCopyLink}
                    className="press flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-[14px] px-3.5 text-left text-sm font-semibold text-[#1E1A24] transition hover:bg-[#EEEAF4]"
                  >
                    <Copy aria-hidden="true" className="h-4 w-4 text-[#4B4163]" />
                    <span>Copier le lien</span>
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setHeartPop(!isFav)
                toggleFavorite(article.id)
              }}
              aria-label={isFav ? 'Retirer des coups de cœur' : 'Ajouter aux coups de cœur'}
              aria-pressed={isFav}
              className="press flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-white/92"
            >
              <HeartIcon filled={isFav} size={19} pop={heartPop} onAnimationEnd={() => setHeartPop(false)} />
            </button>
          </div>
        </div>

        {images.length > 1 && (
          <div role="group" aria-label="Photos de l’article" className="absolute top-[420px] right-0 left-0 flex justify-center gap-2.5">
            {images.map((src, idx) => (
              <button
                key={`${src}-${idx}`}
                type="button"
                onClick={() => setActivePhotoIndex(idx)}
                aria-label={`Photo ${idx + 1}`}
                aria-pressed={idx === activePhotoIndex}
                className={`press relative h-[52px] w-[52px] cursor-pointer overflow-hidden rounded-full border-[3px] bg-white ${
                  idx === activePhotoIndex ? 'border-[#1E1A24]' : 'border-white'
                }`}
              >
                <Image src={src} alt="" fill sizes="52px" className="object-cover" />
              </button>
            ))}
          </div>
        )}

        <div className="relative -mt-2 flex min-h-[352px] flex-col rounded-t-[32px] bg-white px-6 pt-[22px] pb-[30px]">
          <div className="flex items-baseline justify-between gap-3">
            <h1 className="text-[22px] leading-7">{article.title}</h1>
            <p className="text-[17px] font-semibold whitespace-nowrap">{formatFcfa(article.priceFcfa)}</p>
          </div>
          <div className="mt-3.5 flex flex-wrap gap-2">
            {chips.map((c, i) => (
              <span key={c} className={`rounded-full px-3 py-[7px] text-[13px] font-medium ${i === 0 && article.size ? 'bg-[#F4F1F6]' : 'bg-[#EEEAF4]'}`}>
                {c}
              </span>
            ))}
          </div>
          {article.description && (
            <p className="mt-3.5 text-sm leading-5 text-[#6B6573]">{article.description}</p>
          )}

          {!user?.isAdmin && (
            <div className="mt-auto flex gap-2.5 pt-6">
              <button
                type="button"
                onClick={() => addThen(true)}
                className="press flex h-14 flex-1 cursor-pointer items-center justify-center rounded-full bg-[#4B4163] text-base font-semibold text-white"
              >
                Acheter
              </button>
              <button
                type="button"
                onClick={() => addThen(false)}
                aria-label={inCart ? 'Déjà dans le panier' : 'Ajouter au panier'}
                aria-pressed={inCart}
                className="press flex h-14 w-14 cursor-pointer items-center justify-center rounded-full bg-[#BDB3D6] text-[#1E1A24]"
              >
                <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
                  {inCart ? <path d="m6 12 4 4 8-8" strokeLinecap="round" /> : <><path d="M5 8h14l-1 12H6Z" /><path d="M9 8a3 3 0 0 1 6 0" /></>}
                </svg>
              </button>
            </div>
          )}

          <div className="mt-5">
            {/* Signalement du vendeur / de l'annonce (CDC §9 : connecté uniquement, jamais son propre article) */}
            {canReport && (
              <div>
                <button
                  type="button"
                  onClick={() => {
                    setReportOpen((prev) => !prev)
                    setReportStatus(null)
                  }}
                  className="inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold text-[#6B6573] hover:text-[#4B4163] cursor-pointer"
                >
                  <Flag className="h-3.5 w-3.5 text-[#9A4864]" />
                  <span>Signaler ce vendeur</span>
                </button>

                {reportOpen && (
                  <div className="mt-3 rounded-2xl border border-[#F2C4D2] bg-[#F7E6EC] p-4">
                    {reportStatus?.ok ? (
                      <p role="status" className="text-xs font-semibold text-[#15803D]">
                        {reportStatus.text}
                      </p>
                    ) : (
                      <form onSubmit={handleReport} className="space-y-3">
                        <div>
                          <label
                            htmlFor="report-reason"
                            className="block text-xs font-bold text-[#1E1A24]"
                          >
                            Motif du signalement
                          </label>
                          <input
                            id="report-reason"
                            type="text"
                            required
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            aria-invalid={Boolean(reportStatus && !reportStatus.ok)}
                            aria-describedby={reportStatus && !reportStatus.ok ? 'article-report-error' : undefined}
                            className="mt-1 h-11 w-full rounded-xl border border-[#DCD6E3] bg-white px-3 text-xs text-[#1E1A24] focus:border-[#4B4163] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4B4163]/40"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="report-details"
                            className="block text-xs font-semibold text-[#1E1A24]"
                          >
                            Précisions (optionnel)
                          </label>
                          <textarea
                            id="report-details"
                            rows={2}
                            value={details}
                            onChange={(e) => setDetails(e.target.value)}
                            className="mt-1 w-full rounded-xl border border-[#DCD6E3] bg-white p-2.5 text-xs text-[#1E1A24] focus:border-[#4B4163] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4B4163]/40"
                          />
                        </div>
                        {reportStatus && !reportStatus.ok && (
                          <p
                            id="article-report-error"
                            role="alert"
                            className="rounded-xl bg-[#FEF2F2] px-3 py-2 text-xs font-semibold text-[#B91C1C]"
                          >
                            {reportStatus.text}
                          </p>
                        )}
                        <button
                          type="submit"
                          disabled={submitting}
                          className="press h-11 rounded-full border border-[#4B4163] bg-white px-5 text-xs font-bold text-[#4B4163] hover:bg-[#EEEAF4] cursor-pointer disabled:opacity-50"
                        >
                          {submitting ? 'Envoi…' : 'Envoyer le signalement'}
                        </button>
                      </form>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {similarArticles.length > 0 && (
        <section
          aria-labelledby="similar-articles-heading"
          className="mx-auto mt-8 max-w-6xl px-4 sm:px-6 lg:px-8"
        >
          <h2 id="similar-articles-heading" className="text-lg leading-6 text-[#1E1A24] sm:text-xl">
            Dans le même esprit
          </h2>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {similarArticles.map((similar) => (
              <ArticleCard key={similar.id} article={similar} />
            ))}
          </div>
        </section>
      )}
    </>
  )
}
