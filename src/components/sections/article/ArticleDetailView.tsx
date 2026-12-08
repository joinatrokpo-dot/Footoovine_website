'use client'

import { ArrowLeft, CheckCircle2, Flag, Heart, ShieldCheck, ShoppingCart } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'

import { useFootoovine } from '@/context/FootoovineContext'
import { reportSeller } from '@/lib/actions/reportSeller'
import { formatFcfa, type CatalogArticle } from '@/lib/prototype-data'

export function ArticleDetailView({ article }: { article: CatalogArticle }) {
  const { user, favorites, toggleFavorite, addToCart, setCartOpen, deliveryFeeFcfa } =
    useFootoovine()
  const isFav = favorites.includes(article.id)

  const [reportOpen, setReportOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [details, setDetails] = useState('')
  const [reportStatus, setReportStatus] = useState<{ ok: boolean; text: string } | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!reason.trim() || submitting) return
    setSubmitting(true)
    const res = await reportSeller({
      articleId: article.id,
      reason: reason.trim(),
      details: details.trim() || undefined,
    })
    setSubmitting(false)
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
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
      <Link
        href="/catalogue"
        className="inline-flex items-center gap-2 text-sm font-bold text-[#6D28D9] transition hover:text-[#7C3AED]"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Retour au catalogue</span>
      </Link>

      {/* Fiche article (Charte p. 10 : photo 4:5, feuille blanche radius-xl, bloc vendeuse violet-50) */}
      <div className="mt-5 overflow-hidden rounded-[32px] border border-[#E9E2F7] bg-white shadow-[0_12px_32px_-16px_rgba(46,16,101,0.14)] md:grid md:grid-cols-12">
        <div className="relative aspect-[4/5] bg-[#FAF9FC] md:col-span-6">
          <Image
            src={article.image || '/images/articles/chemise-lin.jpg'}
            alt={article.title}
            fill
            loading="eager"
            sizes="(max-width: 768px) 100vw, 50vw"
            className="object-cover"
          />

          <button
            type="button"
            onClick={() => toggleFavorite(article.id)}
            aria-label={isFav ? 'Retirer des favoris' : 'Ajouter aux favoris'}
            aria-pressed={isFav}
            className="absolute top-4 right-4 flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-md transition hover:scale-105 cursor-pointer"
          >
            <Heart
              className={`h-5 w-5 ${
                isFav ? 'fill-[#EC4899] text-[#EC4899]' : 'text-[#6B6880]'
              }`}
            />
          </button>
        </div>

        <div className="relative z-10 -mt-6 flex flex-col justify-between rounded-t-[32px] bg-white p-6 sm:p-8 md:col-span-6 md:mt-0 md:rounded-none">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#F3EEFF] px-3.5 py-1 text-xs font-bold text-[#6D28D9]">
                {article.category}
              </span>
              <span
                className={`rounded-full px-3.5 py-1 text-xs font-bold ${
                  article.condition === 'Neuf'
                    ? 'bg-[#FDF2F8] text-[#BE185D] ring-1 ring-[#FBCFE8]'
                    : 'bg-[#F3EEFF] text-[#6D28D9]'
                }`}
              >
                {article.condition}
              </span>
              {article.size && (
                <span className="rounded-full border border-[#E9E2F7] px-3.5 py-1 text-xs font-semibold text-[#2E1065]">
                  Taille {article.size}
                </span>
              )}
            </div>

            <h1 className="mt-4 ftv-titre-1 text-[#2E1065]">{article.title}</h1>
            <p className="mt-2 text-2xl font-extrabold text-[#7C3AED] tabular-nums">
              {formatFcfa(article.priceFcfa)}
            </p>
            <p className="mt-1 text-xs text-[#6B6880]">
              Livraison coordonnée : {formatFcfa(deliveryFeeFcfa)} (hors commission, à la charge de
              l’acheteur).
            </p>

            {/* Bloc vendeuse sur violet-50 pour rassurer (Charte p. 10) */}
            <div className="mt-5 flex items-center gap-3 rounded-2xl bg-[#F3EEFF] p-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#7C3AED] text-sm font-extrabold text-white">
                {(article.sellerLabel || 'V').charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[#2E1065]">
                  {article.sellerLabel || 'Membre Footoovine'}
                </p>
                <p className="text-xs text-[#6D28D9]">
                  {article.city ? `${article.city} · ` : ''}Annonce vérifiée par l’équipe
                </p>
              </div>
            </div>

            <p className="mt-5 text-base leading-relaxed text-[#2E1065]">{article.description}</p>

            {article.detailsNote && (
              <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-[#E9E2F7] bg-[#FAF9FC] p-3.5 text-xs text-[#6B6880]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#7C3AED]" />
                <span>{article.detailsNote}</span>
              </div>
            )}

            <div className="mt-4 flex items-start gap-2.5 rounded-2xl bg-[#FAF9FC] p-3.5 text-xs text-[#6B6880]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#7C3AED]" />
              <span>
                Délai de retour acheteur de 48 h après notification pour signaler un problème.
              </span>
            </div>
          </div>

          <div className="mt-7 space-y-4 border-t border-[#E9E2F7] pt-5">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  addToCart(article)
                  setCartOpen(true)
                }}
                className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#7C3AED] px-6 text-[15px] font-bold text-white shadow-[0_12px_28px_-10px_rgba(124,58,237,0.42)] transition hover:bg-[#6D28D9] cursor-pointer"
              >
                <ShoppingCart className="h-4 w-4" />
                <span>Ajouter au panier</span>
              </button>

              <button
                type="button"
                onClick={() => toggleFavorite(article.id)}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-[#7C3AED] bg-white px-5 text-sm font-bold text-[#6D28D9] transition hover:bg-[#F3EEFF] cursor-pointer"
              >
                <Heart
                  className={`h-4 w-4 ${
                    isFav ? 'fill-[#EC4899] text-[#EC4899]' : 'text-[#6D28D9]'
                  }`}
                />
                <span>{isFav ? 'Favori' : 'Sauvegarder'}</span>
              </button>
            </div>

            {/* Signalement du vendeur / de l'annonce (CDC §9) */}
            <div>
              <button
                type="button"
                onClick={() => {
                  setReportOpen((prev) => !prev)
                  setReportStatus(null)
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B6880] hover:text-[#6D28D9] cursor-pointer"
              >
                <Flag className="h-3.5 w-3.5 text-[#BE185D]" />
                <span>Signaler ce vendeur ou cette annonce</span>
              </button>

              {reportOpen && (
                <div className="mt-3 rounded-2xl border border-[#FBCFE8] bg-[#FDF2F8] p-4">
                  {!user ? (
                    <p className="text-xs text-[#2E1065]">
                      <Link
                        href={`/connexion?next=/article/${article.id}`}
                        className="font-bold text-[#6D28D9] underline"
                      >
                        Connecte-toi
                      </Link>{' '}
                      pour envoyer un signalement à l’équipe Footoovine.
                    </p>
                  ) : reportStatus ? (
                    <p
                      className={`text-xs font-semibold ${
                        reportStatus.ok ? 'text-[#15803D]' : 'text-[#B91C1C]'
                      }`}
                    >
                      {reportStatus.text}
                    </p>
                  ) : (
                    <form onSubmit={handleReport} className="space-y-3">
                      <div>
                        <label
                          htmlFor="report-reason"
                          className="block text-xs font-bold text-[#2E1065]"
                        >
                          Motif du signalement
                        </label>
                        <input
                          id="report-reason"
                          type="text"
                          required
                          value={reason}
                          onChange={(e) => setReason(e.target.value)}
                          placeholder="Ex. Photos non conformes ou prix suspect"
                          className="mt-1 h-10 w-full rounded-xl border border-[#E9E2F7] bg-white px-3 text-xs text-[#2E1065] focus:border-[#7C3AED] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="report-details"
                          className="block text-xs font-semibold text-[#2E1065]"
                        >
                          Précisions (optionnel)
                        </label>
                        <textarea
                          id="report-details"
                          rows={2}
                          value={details}
                          onChange={(e) => setDetails(e.target.value)}
                          placeholder="Donne quelques détails pour aider la modération…"
                          className="mt-1 w-full rounded-xl border border-[#E9E2F7] bg-white p-2.5 text-xs text-[#2E1065] focus:border-[#7C3AED] focus:outline-none"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={submitting}
                        className="h-10 rounded-full border border-[#7C3AED] bg-white px-5 text-xs font-bold text-[#6D28D9] hover:bg-[#F3EEFF] cursor-pointer disabled:opacity-50"
                      >
                        {submitting ? 'Envoi…' : 'Envoyer le signalement'}
                      </button>
                    </form>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
