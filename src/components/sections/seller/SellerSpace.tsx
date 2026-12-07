'use client'

import {
  CheckCircle2,
  Coins,
  FileText,
  Package,
  Plus,
  Send,
  Truck,
  Upload,
} from 'lucide-react'
import Image from 'next/image'
import { useState } from 'react'

import {
  CATEGORIES,
  calculateCommissionSplit,
  formatFcfa,
  type ArticleCondition,
  type CategoryName,
  type SellerSubmission,
} from '@/lib/prototype-data'

interface SellerSpaceProps {
  submissions: SellerSubmission[]
  commissionRate: number
  onSubmitArticle: (draft: {
    title: string
    category: CategoryName
    priceFcfa: number
    condition: ArticleCondition
    size?: string
    description: string
  }) => void
  onMarkDeliverySent: (submissionId: string) => void
}

export function SellerSpace({
  submissions,
  commissionRate,
  onSubmitArticle,
  onMarkDeliverySent,
}: SellerSpaceProps) {
  const [formOpen, setFormOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState<CategoryName>('Vêtements')
  const [price, setPrice] = useState('5000')
  const [condition, setCondition] = useState<ArticleCondition>('Seconde main')
  const [size, setSize] = useState('')
  const [description, setDescription] = useState('')
  const [photoLabel, setPhotoLabel] = useState('')

  const numericPrice = Math.max(0, Number(price) || 0)
  const split = calculateCommissionSplit(numericPrice, commissionRate)

  const soldSubmissions = submissions.filter((s) => s.sold)
  const totalSalesFcfa = soldSubmissions.reduce((sum, s) => sum + s.priceFcfa, 0)
  const totalNetSellerFcfa = soldSubmissions.reduce(
    (sum, s) => sum + calculateCommissionSplit(s.priceFcfa, commissionRate).sellerShareFcfa,
    0,
  )

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim() || numericPrice <= 0 || !description.trim()) return
    onSubmitArticle({
      title: title.trim(),
      category,
      priceFcfa: numericPrice,
      condition,
      size: size.trim() || undefined,
      description: description.trim(),
    })
    setTitle('')
    setPrice('5000')
    setSize('')
    setDescription('')
    setPhotoLabel('')
    setFormOpen(false)
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      {/* Carte « Mes revenus vendeur » style app bancaire */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="relative overflow-hidden rounded-[32px] bg-[#7C3AED] p-7 text-white shadow-[0_24px_48px_-20px_rgba(124,58,237,0.45)] lg:col-span-7 animate-ftv-enter">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-16 -right-16 h-56 w-56 rounded-full bg-[#9461F5]/75"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-10 right-12 h-24 w-24 rounded-full bg-[#EC4899]/65"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-12 left-10 h-36 w-36 rounded-full bg-[#F472B6]/60"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-14 bottom-8 h-12 w-12 rounded-full bg-[#FBCFE8]/55"
          />

          <div className="relative z-10">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1 text-xs font-semibold">
                <Coins className="h-3.5 w-3.5 text-[#FBCFE8]" />
                <span>Mes revenus vendeur</span>
              </span>
              <span className="text-xs font-semibold text-[#FBCFE8]">
                Part vendeur : {100 - commissionRate} % · Commission : {commissionRate} %
              </span>
            </div>

            <div className="mt-6">
              <p className="text-sm text-white/80">Revenus nets cumulés sur vos ventes</p>
              <p className="mt-1 text-4xl font-extrabold tracking-tight tabular-nums">
                {formatFcfa(totalNetSellerFcfa)}
              </p>
              <p className="mt-1 text-xs text-white/75 tabular-nums">
                Volume brut vendu : {formatFcfa(totalSalesFcfa)} (hors frais de livraison)
              </p>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl bg-white/12 p-3.5">
                <p className="text-[11px] text-white/75">Articles soumis</p>
                <p className="mt-1 text-xl font-extrabold tabular-nums">{submissions.length}</p>
              </div>
              <div className="rounded-2xl bg-white/12 p-3.5">
                <p className="text-[11px] text-white/75">Ventes réalisées</p>
                <p className="mt-1 text-xl font-extrabold tabular-nums">{soldSubmissions.length}</p>
              </div>
              <div className="rounded-2xl bg-white/12 p-3.5">
                <p className="text-[11px] text-white/75">Taux appliqué</p>
                <p className="mt-1 text-xl font-extrabold tabular-nums">
                  {100 - commissionRate} / {commissionRate}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Action principale : Proposer un article */}
        <div className="flex flex-col justify-between rounded-[32px] border border-[#EDE9FE] bg-white p-7 shadow-sm lg:col-span-5 animate-ftv-enter-delay-1">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-[#F3EEFF] px-3.5 py-1 text-xs font-bold text-[#6D28D9]">
              <Package className="h-3.5 w-3.5" />
              <span>Espace Vendeur</span>
            </span>
            <h1 className="mt-4 text-2xl font-extrabold text-[#2E1065]">
              Vendez vos articles simplement
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#6B6880]">
              Soumettez vos articles avec des photos nettes, non retouchées. L’équipe Footoovine
              vérifie chaque proposition avant publication.
            </p>
          </div>

          <div className="mt-6 space-y-3">
            <button
              type="button"
              onClick={() => setFormOpen((prev) => !prev)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#7C3AED] px-5 py-3.5 text-sm font-bold text-white shadow-md shadow-[#7C3AED]/20 transition hover:bg-[#6D28D9] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Proposer un article à la vente</span>
            </button>
            <a
              href="#politique-de-vente"
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-[#EDE9FE] bg-white px-5 py-3 text-xs font-bold text-[#6D28D9] hover:border-[#7C3AED]"
            >
              <FileText className="h-4 w-4" />
              <span>Consulter la politique de vente</span>
            </a>
          </div>
        </div>
      </div>

      {/* Formulaire de soumission d'article */}
      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="rounded-[32px] border border-[#DDD6FE] bg-white p-6 shadow-sm sm:p-8 animate-ftv-enter"
        >
          <div className="flex items-center justify-between border-b border-[#EDE9FE] pb-4">
            <div>
              <h2 className="text-lg font-extrabold text-[#2E1065]">
                Proposer un article à la vente
              </h2>
              <p className="text-xs text-[#6B6880]">
                Vêtements lavés, repassés et pliés · Photos face, dos, côtés et aisselles.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="text-xs font-semibold text-[#6B6880] hover:text-[#2E1065] cursor-pointer"
            >
              Fermer
            </button>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-[#2E1065]">Nom de l’article</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex. Veste en jean légère"
                className="mt-1.5 h-11 w-full rounded-xl border border-[#EDE9FE] px-3 text-sm text-[#2E1065] focus:border-[#7C3AED] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#2E1065]">Catégorie</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as CategoryName)}
                className="mt-1.5 h-11 w-full rounded-xl border border-[#EDE9FE] bg-white px-3 text-sm text-[#2E1065] focus:border-[#7C3AED] focus:outline-none"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#2E1065]">État</label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value as ArticleCondition)}
                className="mt-1.5 h-11 w-full rounded-xl border border-[#EDE9FE] bg-white px-3 text-sm text-[#2E1065] focus:border-[#7C3AED] focus:outline-none"
              >
                <option value="Neuf">Neuf (jamais utilisé)</option>
                <option value="Seconde main">Seconde main</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#2E1065]">
                Prix souhaité (FCFA)
              </label>
              <input
                type="number"
                min={500}
                step={250}
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-[#EDE9FE] px-3 text-sm text-[#2E1065] tabular-nums focus:border-[#7C3AED] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#2E1065]">
                Taille (si pertinente)
              </label>
              <input
                type="text"
                value={size}
                onChange={(e) => setSize(e.target.value)}
                placeholder="Ex. M, 39, Unique"
                className="mt-1.5 h-11 w-full rounded-xl border border-[#EDE9FE] px-3 text-sm text-[#2E1065] focus:border-[#7C3AED] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2 rounded-2xl bg-[#F3EEFF]/70 p-3.5">
              <p className="text-xs font-bold text-[#2E1065]">Calcul automatique Footoovine</p>
              <div className="mt-1.5 flex flex-wrap items-center gap-4 text-xs tabular-nums">
                <span className="text-[#6D28D9]">
                  Vous recevez ({split.sellerRatePercent} %) :{' '}
                  <strong>{formatFcfa(split.sellerShareFcfa)}</strong>
                </span>
                <span className="text-[#6B6880]">
                  Commission ({commissionRate} %) :{' '}
                  <strong>{formatFcfa(split.commissionFcfa)}</strong>
                </span>
              </div>
            </div>
          </div>

          <div className="mt-4">
            <label className="block text-xs font-bold text-[#2E1065]">
              Description et précisions utiles
            </label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Matière, coupe, défaut éventuel signalé honnêtement…"
              className="mt-1.5 w-full rounded-xl border border-[#EDE9FE] p-3 text-sm text-[#2E1065] focus:border-[#7C3AED] focus:outline-none"
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-[#EDE9FE] bg-white px-4 py-2.5 text-xs font-bold text-[#6D28D9] hover:border-[#7C3AED]">
              <Upload className="h-4 w-4" />
              <span>
                {photoLabel
                  ? `Photos sélectionnées : ${photoLabel}`
                  : 'Joindre les photos réelles (face, dos, côtés)'}
              </span>
              <input
                type="file"
                accept="image/*"
                multiple
                className="sr-only"
                onChange={(e) =>
                  setPhotoLabel(
                    e.target.files && e.target.files.length > 0
                      ? `${e.target.files.length} fichier(s)`
                      : '',
                  )
                }
              />
            </label>

            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-2xl bg-[#7C3AED] px-6 py-3 text-sm font-bold text-white hover:bg-[#6D28D9] cursor-pointer"
            >
              <Send className="h-4 w-4" />
              <span>Soumettre pour validation</span>
            </button>
          </div>
        </form>
      )}

      {/* Liste des articles du vendeur et statuts */}
      <section className="rounded-[32px] border border-[#EDE9FE] bg-white p-6 sm:p-8">
        <h2 className="text-xl font-extrabold text-[#2E1065]">Mes articles et leur statut</h2>
        <p className="mt-1 text-sm text-[#6B6880]">
          Un article passe par les étapes : En attente de validation → Accepté → Publié.
        </p>

        <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {submissions.map((item) => {
            const itemSplit = calculateCommissionSplit(item.priceFcfa, commissionRate)
            return (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-[24px] border border-[#EDE9FE] bg-white p-4"
              >
                <div>
                  <div className="flex items-start gap-3.5">
                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-[#F3EEFF]">
                      <Image
                        src={item.image}
                        alt={item.title}
                        fill
                        sizes="64px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          item.status === 'Publié'
                            ? 'bg-[#7C3AED] text-white'
                            : item.status === 'Accepté'
                              ? 'bg-[#F3EEFF] text-[#6D28D9]'
                              : item.status === 'Refusé'
                                ? 'bg-[#FDF2F8] text-[#6D28D9] ring-1 ring-[#FBCFE8]'
                                : 'bg-[#F3EEFF]/60 text-[#6B6880]'
                        }`}
                      >
                        {item.status}
                      </span>
                      <h3 className="mt-1.5 truncate text-sm font-extrabold text-[#2E1065]">
                        {item.title}
                      </h3>
                      <p className="text-xs text-[#6B6880]">
                        {item.category} · {item.condition}
                      </p>
                    </div>
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-[#6B6880]">{item.description}</p>

                  {item.adminFeedback && (
                    <div className="mt-3 rounded-xl bg-[#FDF2F8] p-2.5 text-xs text-[#2E1065]">
                      <strong>Message équipe Footoovine :</strong> {item.adminFeedback}
                    </div>
                  )}
                </div>

                <div className="mt-4 border-t border-[#F3EEFF] pt-3">
                  <div className="flex items-center justify-between text-xs tabular-nums">
                    <span className="text-[#6B6880]">Prix : {formatFcfa(item.priceFcfa)}</span>
                    <span className="font-bold text-[#7C3AED]">
                      Net vendeur : {formatFcfa(itemSplit.sellerShareFcfa)}
                    </span>
                  </div>

                  {item.sold && !item.deliveryMarkedSent && (
                    <button
                      type="button"
                      onClick={() => onMarkDeliverySent(item.id)}
                      className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#7C3AED] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#6D28D9] cursor-pointer"
                    >
                      <Truck className="h-4 w-4" />
                      <span>Livraison envoyée</span>
                    </button>
                  )}

                  {item.sold && item.deliveryMarkedSent && (
                    <div className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#F3EEFF] px-3 py-2 text-xs font-semibold text-[#6D28D9]">
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Colis remis au coursier (délai retour 48 h)</span>
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* Rubrique dédiée « Politique de vente » dans la partie inférieure de l'espace Vendeur (Cahier des charges §10) */}
      <section
        id="politique-de-vente"
        className="rounded-[32px] border border-[#EDE9FE] bg-[#F3EEFF]/45 p-6 sm:p-8"
      >
        <div className="flex items-center gap-2.5">
          <FileText className="h-5 w-5 text-[#7C3AED]" />
          <h2 className="text-xl font-extrabold text-[#2E1065]">Politique de vente</h2>
        </div>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#6B6880]">
          Conditions destinées aux vendeurs qui souhaitent proposer leurs articles sur Footoovine.
          Après examen et validation, les articles retenus sont publiés sur la plateforme.
        </p>

        <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-2xl bg-white p-4">
            <h3 className="text-sm font-bold text-[#2E1065]">État et préparation des articles</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#6B6880]">
              Les vêtements doivent être lavés, repassés, soigneusement pliés et sans détérioration.
              Les accessoires doivent être propres et nettoyés.
            </p>
          </div>
          <div className="rounded-2xl bg-white p-4">
            <h3 className="text-sm font-bold text-[#2E1065]">Présentation et photos</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#6B6880]">
              Le vendeur prépare ses photos sans retouche : avant, arrière, côtés et détails utiles
              (notamment les aisselles pour les vêtements).
            </p>
          </div>
          <div className="rounded-2xl bg-white p-4">
            <h3 className="text-sm font-bold text-[#2E1065]">
              Commission ({commissionRate} % / {100 - commissionRate} %)
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#6B6880]">
              Sur un article à 5 000 FCFA (taux de référence 30 %), Footoovine perçoit 1 500 FCFA
              et le vendeur reçoit 3 500 FCFA. Frais de livraison séparés à la charge de l’acheteur.
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
