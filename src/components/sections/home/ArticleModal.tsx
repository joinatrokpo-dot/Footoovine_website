'use client'

import { CheckCircle2, Flag, ShoppingCart, X } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useRef, useState } from 'react'

import { HeartIcon } from '@/components/sections/home/ArticleCard'
import { useFootoovine } from '@/context/FootoovineContext'
import { reportSeller } from '@/lib/actions/reportSeller'
import { formatFcfa, type CatalogArticle } from '@/lib/prototype-data'

interface ArticleModalProps {
  article: CatalogArticle | null
  isFavorite: boolean
  onClose: () => void
  onToggleFavorite: (articleId: string) => void
  onAddToCart: (article: CatalogArticle) => boolean
}

export function ArticleModal({
  article,
  isFavorite,
  onClose,
  onToggleFavorite,
  onAddToCart,
}: ArticleModalProps) {
  const { user } = useFootoovine()
  const [reportOpen, setReportOpen] = useState(false)
  const [reportReason, setReportReason] = useState('')
  const [reportFeedback, setReportFeedback] = useState<{ ok: boolean; text: string } | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [heartPop, setHeartPop] = useState(false)
  const submittingRef = useRef(false)

  if (!article) return null

  const canReport = Boolean(user && !(user.sellerLabel && article.sellerLabel === user.sellerLabel))

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!reportReason.trim() || submittingRef.current) return
    submittingRef.current = true
    setReportFeedback(null)
    setSubmitting(true)
    try {
      const res = await reportSeller({ articleId: article.id, reason: reportReason.trim() })
      if (res.ok) {
        setReportFeedback({
          ok: true,
          text: 'Signalement transmis à l’équipe Footoovine pour vérification.',
        })
        setReportReason('')
      } else {
        setReportFeedback({ ok: false, text: res.error })
      }
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={article.title}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E1A24]/35 p-4 backdrop-blur-sm"
    >
      <div className="relative max-h-[90dvh] w-full max-w-3xl overflow-y-auto rounded-[32px] border border-[#DCD6E3] bg-white p-6 shadow-2xl sm:p-8 animate-ftv-enter">
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer la fiche article"
          className="absolute top-5 right-5 flex h-11 w-11 items-center justify-center rounded-full bg-[#EEEAF4] text-[#4B4163] hover:bg-[#EEEAF4] cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="grid gap-7 md:grid-cols-12">
          <div className="relative aspect-[4/5] overflow-hidden rounded-[24px] bg-[#F4F1F6] md:col-span-6">
            <Image
              src={article.image || '/images/articles/chemise-bleue.jpg'}
              alt={article.title}
              fill
              loading="eager"
              sizes="(max-width: 768px) 100vw, 400px"
              className="object-cover"
            />
          </div>

          <div className="flex flex-col justify-between md:col-span-6">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#EEEAF4] px-3 py-1 text-xs font-bold text-[#4B4163]">
                  {article.category}
                </span>
                <span className="rounded-full bg-[#F7E6EC] px-3 py-1 text-xs font-bold text-[#9A4864] ring-1 ring-[#F2C4D2]">
                  {article.condition}
                </span>
                {article.size && (
                  <span className="rounded-full border border-[#DCD6E3] px-3 py-1 text-xs font-semibold text-[#1E1A24]">
                    Taille {article.size}
                  </span>
                )}
              </div>

              <h2 className="mt-4 text-2xl font-extrabold text-[#1E1A24]">{article.title}</h2>
              <p className="mt-2 ftv-prix text-2xl">{formatFcfa(article.priceFcfa)}</p>
              <p className="mt-1 text-xs text-[#6B6573]">
                Frais de livraison calculés séparément au moment de la commande.
              </p>

              <p className="mt-5 text-sm leading-relaxed text-[#1E1A24]">{article.description}</p>

              {article.detailsNote && (
                <div className="mt-4 rounded-2xl bg-[#EEEAF4] p-3.5 text-xs text-[#4B4163]">
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#4B4163]" />
                    <span>{article.detailsNote}</span>
                  </div>
                </div>
              )}

              <div className="mt-4 rounded-2xl bg-[#EEEAF4]/60 p-3 text-xs text-[#6B6573]">
                Proposé par <strong className="text-[#1E1A24]">{article.sellerLabel}</strong>
                {article.city ? ` · ${article.city}` : ''}
              </div>
            </div>

            <div className="mt-6 space-y-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onAddToCart(article)
                    onClose()
                  }}
                  className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#4B4163] px-5 text-[15px] font-bold text-white transition hover:bg-[#4B4163] cursor-pointer"
                >
                  <ShoppingCart className="h-4 w-4" />
                  <span>Ajouter au panier</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setHeartPop(!isFavorite)
                    onToggleFavorite(article.id)
                  }}
                  aria-label={isFavorite ? 'Retirer des coups de cœur' : 'Ajouter aux coups de cœur'}
                  aria-pressed={isFavorite}
                  className="press inline-flex h-12 w-12 items-center justify-center rounded-full border border-[#DCD6E3] bg-white hover:border-[#4B4163] cursor-pointer"
                >
                  <HeartIcon
                    filled={isFavorite}
                    size={20}
                    pop={heartPop}
                    onAnimationEnd={() => setHeartPop(false)}
                  />
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <Link
                  href={`/article/${article.id}`}
                  onClick={onClose}
                  className="text-xs font-bold text-[#4B4163] hover:underline"
                >
                  Ouvrir la page complète
                </Link>

                {canReport && (
                  <button
                    type="button"
                    onClick={() => {
                      setReportOpen((v) => !v)
                      setReportFeedback(null)
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B6573] hover:text-[#4B4163] cursor-pointer"
                  >
                    <Flag className="h-3.5 w-3.5 text-[#9A4864]" />
                    <span>Signaler ce vendeur</span>
                  </button>
                )}
              </div>

              {canReport && reportOpen && (
                <form
                  onSubmit={handleSubmitReport}
                  className="rounded-2xl border border-[#F2C4D2] bg-[#F7E6EC] p-3.5"
                >
                  {reportFeedback?.ok ? (
                    <p role="status" className="text-xs font-semibold text-[#15803D]">
                      {reportFeedback.text}
                    </p>
                  ) : (
                    <>
                      <label htmlFor="modal-report-reason" className="block text-xs font-bold text-[#1E1A24]">
                        Motif du signalement
                      </label>
                      <textarea
                        id="modal-report-reason"
                        rows={2}
                        required
                        value={reportReason}
                        onChange={(e) => setReportReason(e.target.value)}
                        aria-invalid={Boolean(reportFeedback && !reportFeedback.ok)}
                        aria-describedby={reportFeedback && !reportFeedback.ok ? 'modal-report-error' : undefined}
                        placeholder="Précise la raison du signalement…"
                        className="mt-2 w-full rounded-2xl border border-[#DCD6E3] bg-white p-2.5 text-xs text-[#1E1A24] focus:border-[#4B4163] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4B4163]/40"
                      />
                      {reportFeedback && !reportFeedback.ok && (
                        <p
                          id="modal-report-error"
                          role="alert"
                          className="mt-2 rounded-xl bg-[#FEF2F2] px-3 py-2 text-xs font-semibold text-[#B91C1C]"
                        >
                          {reportFeedback.text}
                        </p>
                      )}
                      <button
                        type="submit"
                        disabled={submitting}
                        className="mt-2 h-11 rounded-full border border-[#4B4163] bg-white px-4 text-xs font-bold text-[#4B4163] hover:bg-[#EEEAF4] cursor-pointer disabled:opacity-50"
                      >
                        {submitting ? 'Envoi…' : 'Envoyer le signalement'}
                      </button>
                    </>
                  )}
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
