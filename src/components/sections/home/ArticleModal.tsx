'use client'

import { CheckCircle2, Flag, Heart, ShoppingCart, X } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'

import { reportSeller } from '@/lib/actions/reportSeller'
import { formatFcfa, type CatalogArticle } from '@/lib/prototype-data'

interface ArticleModalProps {
  article: CatalogArticle | null
  isFavorite: boolean
  onClose: () => void
  onToggleFavorite: (articleId: string) => void
  onAddToCart: (article: CatalogArticle) => void
}

export function ArticleModal({
  article,
  isFavorite,
  onClose,
  onToggleFavorite,
  onAddToCart,
}: ArticleModalProps) {
  const [reportOpen, setReportOpen] = useState(false)
  const [reportReason, setReportReason] = useState('')
  const [reportFeedback, setReportFeedback] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (!article) return null

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!reportReason.trim() || submitting) return
    setSubmitting(true)
    const res = await reportSeller({ articleId: article.id, reason: reportReason.trim() })
    setSubmitting(false)
    if (res.ok) {
      setReportFeedback('Signalement transmis à l’équipe Footoovine pour vérification.')
      setReportReason('')
    } else {
      setReportFeedback(res.error)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={article.title}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2E1065]/35 p-4 backdrop-blur-sm"
    >
      <div className="relative max-h-[90dvh] w-full max-w-3xl overflow-y-auto rounded-[32px] border border-[#E9E2F7] bg-white p-6 shadow-2xl sm:p-8 animate-ftv-enter">
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer la fiche article"
          className="absolute top-5 right-5 flex h-10 w-10 items-center justify-center rounded-full bg-[#F3EEFF] text-[#6D28D9] hover:bg-[#EDE9FE] cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="grid gap-7 md:grid-cols-12">
          <div className="relative aspect-[4/5] overflow-hidden rounded-[24px] bg-[#FAF9FC] md:col-span-6">
            <Image
              src={article.image || '/images/articles/chemise-lin.jpg'}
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
                <span className="rounded-full bg-[#F3EEFF] px-3 py-1 text-xs font-bold text-[#6D28D9]">
                  {article.category}
                </span>
                <span className="rounded-full bg-[#FDF2F8] px-3 py-1 text-xs font-bold text-[#BE185D] ring-1 ring-[#FBCFE8]">
                  {article.condition}
                </span>
                {article.size && (
                  <span className="rounded-full border border-[#E9E2F7] px-3 py-1 text-xs font-semibold text-[#2E1065]">
                    Taille {article.size}
                  </span>
                )}
              </div>

              <h2 className="mt-4 text-2xl font-extrabold text-[#2E1065]">{article.title}</h2>
              <p className="mt-2 ftv-prix text-2xl">{formatFcfa(article.priceFcfa)}</p>
              <p className="mt-1 text-xs text-[#6B6880]">
                Frais de livraison calculés séparément au moment de la commande.
              </p>

              <p className="mt-5 text-sm leading-relaxed text-[#2E1065]">{article.description}</p>

              {article.detailsNote && (
                <div className="mt-4 rounded-2xl bg-[#F3EEFF] p-3.5 text-xs text-[#6D28D9]">
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#7C3AED]" />
                    <span>{article.detailsNote}</span>
                  </div>
                </div>
              )}

              <div className="mt-4 rounded-2xl bg-[#F3EEFF]/60 p-3 text-xs text-[#6B6880]">
                Proposé par <strong className="text-[#2E1065]">{article.sellerLabel}</strong>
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
                  className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#7C3AED] px-5 text-[15px] font-bold text-white transition hover:bg-[#6D28D9] cursor-pointer"
                >
                  <ShoppingCart className="h-4 w-4" />
                  <span>Ajouter au panier</span>
                </button>
                <button
                  type="button"
                  onClick={() => onToggleFavorite(article.id)}
                  aria-label="Ajouter aux favoris"
                  className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-[#E9E2F7] bg-white hover:border-[#7C3AED] cursor-pointer"
                >
                  <Heart
                    className={`h-5 w-5 ${
                      isFavorite ? 'fill-[#EC4899] text-[#EC4899]' : 'text-[#6B6880]'
                    }`}
                  />
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <Link
                  href={`/article/${article.id}`}
                  onClick={onClose}
                  className="text-xs font-bold text-[#6D28D9] hover:underline"
                >
                  Ouvrir la page complète
                </Link>

                <button
                  type="button"
                  onClick={() => {
                    setReportOpen((v) => !v)
                    setReportFeedback(null)
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B6880] hover:text-[#6D28D9] cursor-pointer"
                >
                  <Flag className="h-3.5 w-3.5 text-[#BE185D]" />
                  <span>Signaler ce vendeur</span>
                </button>
              </div>

              {reportOpen && (
                <form
                  onSubmit={handleSubmitReport}
                  className="rounded-2xl border border-[#FBCFE8] bg-[#FDF2F8] p-3.5"
                >
                  {reportFeedback ? (
                    <p className="text-xs font-semibold text-[#6D28D9]">{reportFeedback}</p>
                  ) : (
                    <>
                      <label className="block text-xs font-bold text-[#2E1065]">
                        Motif du signalement
                      </label>
                      <textarea
                        rows={2}
                        required
                        value={reportReason}
                        onChange={(e) => setReportReason(e.target.value)}
                        placeholder="Précise la raison du signalement…"
                        className="mt-2 w-full rounded-2xl border border-[#E9E2F7] bg-white p-2.5 text-xs text-[#2E1065] focus:border-[#7C3AED] focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={submitting}
                        className="mt-2 h-9 rounded-full border border-[#7C3AED] bg-white px-4 text-xs font-bold text-[#6D28D9] hover:bg-[#F3EEFF] cursor-pointer disabled:opacity-50"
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
