'use client'

import { CheckCircle2, Flag, Heart, ShoppingCart, X } from 'lucide-react'
import Image from 'next/image'
import { useState } from 'react'

import { formatFcfa, type CatalogArticle } from '@/lib/prototype-data'

interface ArticleModalProps {
  article: CatalogArticle | null
  isFavorite: boolean
  onClose: () => void
  onToggleFavorite: (articleId: string) => void
  onAddToCart: (article: CatalogArticle) => void
  onReportSeller: (article: CatalogArticle, reason: string) => void
}

export function ArticleModal({
  article,
  isFavorite,
  onClose,
  onToggleFavorite,
  onAddToCart,
  onReportSeller,
}: ArticleModalProps) {
  const [reportOpen, setReportOpen] = useState(false)
  const [reportReason, setReportReason] = useState('')
  const [reportSent, setReportSent] = useState(false)

  if (!article) return null

  const handleSubmitReport = (e: React.FormEvent) => {
    e.preventDefault()
    if (!reportReason.trim()) return
    onReportSeller(article, reportReason.trim())
    setReportSent(true)
    setReportReason('')
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={article.title}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2E1065]/35 p-4 backdrop-blur-sm"
    >
      <div className="relative max-h-[90dvh] w-full max-w-3xl overflow-y-auto rounded-[32px] border border-[#EDE9FE] bg-white p-6 shadow-2xl sm:p-8 animate-ftv-enter">
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer la fiche article"
          className="absolute top-5 right-5 flex h-10 w-10 items-center justify-center rounded-2xl bg-[#F3EEFF] text-[#6D28D9] hover:bg-[#EDE9FE] cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="grid gap-7 md:grid-cols-12">
          <div className="relative aspect-square overflow-hidden rounded-[24px] bg-[#F3EEFF]/50 md:col-span-6">
            <Image
              src={article.image}
              alt={article.title}
              fill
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
                <span className="rounded-full bg-[#FDF2F8] px-3 py-1 text-xs font-bold text-[#6D28D9] ring-1 ring-[#FBCFE8]">
                  {article.condition}
                </span>
                {article.size && (
                  <span className="rounded-full border border-[#EDE9FE] px-3 py-1 text-xs font-semibold text-[#2E1065]">
                    Taille {article.size}
                  </span>
                )}
              </div>

              <h2 className="mt-4 text-2xl font-extrabold text-[#2E1065]">{article.title}</h2>
              <p className="mt-2 text-2xl font-extrabold text-[#7C3AED] tabular-nums">
                {formatFcfa(article.priceFcfa)}
              </p>
              <p className="mt-1 text-xs text-[#6B6880]">
                Frais de livraison calculés séparément au moment de la commande.
              </p>

              <p className="mt-5 text-sm leading-relaxed text-[#2E1065]">{article.description}</p>

              <div className="mt-4 rounded-2xl bg-[#F3EEFF]/70 p-3.5 text-xs text-[#6D28D9]">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#7C3AED]" />
                  <span>{article.detailsNote}</span>
                </div>
              </div>

              <p className="mt-4 text-xs text-[#6B6880]">
                Proposé par <strong className="text-[#2E1065]">{article.sellerLabel}</strong> ·{' '}
                {article.city}
              </p>
            </div>

            <div className="mt-6 space-y-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onAddToCart(article)
                    onClose()
                  }}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#7C3AED] px-5 py-3.5 text-sm font-bold text-white transition hover:bg-[#6D28D9] cursor-pointer"
                >
                  <ShoppingCart className="h-4 w-4" />
                  <span>Ajouter au panier</span>
                </button>
                <button
                  type="button"
                  onClick={() => onToggleFavorite(article.id)}
                  aria-label="Ajouter aux favoris"
                  className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-[#EDE9FE] bg-white hover:border-[#7C3AED] cursor-pointer"
                >
                  <Heart
                    className={`h-5 w-5 ${
                      isFavorite ? 'fill-[#EC4899] text-[#EC4899]' : 'text-[#6B6880]'
                    }`}
                  />
                </button>
              </div>

              {/* Signalement vendeur / annonce (Cahier des charges §9) */}
              <button
                type="button"
                onClick={() => {
                  setReportOpen((v) => !v)
                  setReportSent(false)
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B6880] hover:text-[#6D28D9] cursor-pointer"
              >
                <Flag className="h-3.5 w-3.5 text-[#EC4899]" />
                <span>Signaler ce vendeur ou cette annonce</span>
              </button>

              {reportOpen && (
                <form
                  onSubmit={handleSubmitReport}
                  className="rounded-2xl border border-[#FBCFE8] bg-[#FDF2F8]/60 p-3.5"
                >
                  {reportSent ? (
                    <p className="text-xs font-semibold text-[#6D28D9]">
                      Signalement transmis à l’équipe Footoovine pour vérification.
                    </p>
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
                        placeholder="Précisez la raison du signalement…"
                        className="mt-2 w-full rounded-xl border border-[#EDE9FE] bg-white p-2.5 text-xs text-[#2E1065] focus:border-[#7C3AED] focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="mt-2 rounded-xl bg-[#7C3AED] px-4 py-2 text-xs font-bold text-white hover:bg-[#6D28D9] cursor-pointer"
                      >
                        Envoyer le signalement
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
