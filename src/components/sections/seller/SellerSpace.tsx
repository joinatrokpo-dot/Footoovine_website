'use client'

import {
  CheckCircle2,
  Coins,
  FileText,
  Lock,
  Plus,
  Send,
  Truck,
  Upload,
} from 'lucide-react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { useFootoovine } from '@/context/FootoovineContext'
import { updatePayoutDetails } from '@/lib/actions/auth'
import { markDeliverySent } from '@/lib/actions/delivery'
import { submitArticle, submitFinalListing } from '@/lib/actions/seller'
import {
  calculateCommissionSplit,
  formatFcfa,
  type ArticleCondition,
  type OrderRecord,
  type SellerSubmission,
} from '@/lib/prototype-data'

interface SellerSpaceProps {
  submissions: SellerSubmission[]
  sales: OrderRecord[]
  earnings: {
    pendingFcfa: number
    paidFcfa: number
    payouts: { amountFcfa: number; date: string }[]
  }
  categories: { name: string; hasSize: boolean }[]
  commissionRate: number
  initialMobileMoney?: string
  highlightedArticleId?: string
  highlightedOrderId?: string
}

export function SellerSpace({
  submissions,
  sales,
  earnings,
  categories,
  commissionRate,
  initialMobileMoney,
  highlightedArticleId,
  highlightedOrderId,
}: SellerSpaceProps) {
  const router = useRouter()
  const { showToast } = useFootoovine()

  const defaultCategory = categories[0]?.name ?? 'Vêtements'
  const [formOpen, setFormOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState(defaultCategory)
  const [price, setPrice] = useState('5000')
  const [condition, setCondition] = useState<ArticleCondition>('Seconde main')
  const [size, setSize] = useState('')
  const [description, setDescription] = useState('')
  const [photos, setPhotos] = useState<File[]>([])
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  // Double validation / final listing editor
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [editPrice, setEditPrice] = useState('')
  const [editSize, setEditSize] = useState('')
  const [editDescription, setEditDescription] = useState('')
  const [editPhotos, setEditPhotos] = useState<File[]>([])
  const [editError, setEditError] = useState<string | null>(null)
  const [editBusy, setEditBusy] = useState(false)

  // Delivery button
  const [sendingOrderId, setSendingOrderId] = useState<string | null>(null)

  // Payout Mobile Money (CDC §9)
  const [mobileMoney, setMobileMoney] = useState(initialMobileMoney ?? '')
  const [currentPassword, setCurrentPassword] = useState('')
  const [payoutFeedback, setPayoutFeedback] = useState<{ ok: boolean; text: string } | null>(null)
  const [payoutBusy, setPayoutBusy] = useState(false)

  const numericPrice = Math.max(0, Number(price) || 0)
  const split = calculateCommissionSplit(numericPrice, commissionRate)

  const soldCount = submissions.filter((s) => s.sold).length
  const onlineCount = submissions.filter((s) => s.status === 'Publié' && !s.sold).length
  const toShipCount = sales.filter((s) => s.statusLabel === 'Payée').length

  const handleSubmitArticle = async (e: React.FormEvent) => {
    e.preventDefault()
    if (submitting) return
    setSubmitError(null)
    const formData = new FormData()
    formData.set('title', title.trim())
    formData.set('category', category)
    formData.set('priceFcfa', String(numericPrice))
    formData.set('condition', condition)
    if (size.trim()) formData.set('size', size.trim())
    formData.set('description', description.trim())
    for (const file of photos) formData.append('photos', file)

    setSubmitting(true)
    const res = await submitArticle(formData)
    setSubmitting(false)

    if (!res.ok) {
      setSubmitError(res.error)
      return
    }
    setTitle('')
    setPrice('5000')
    setSize('')
    setDescription('')
    setPhotos([])
    setFormOpen(false)
    showToast('Article soumis à Footoovine pour validation.')
    router.refresh()
  }

  const startEditing = (item: SellerSubmission) => {
    setEditingId(item.id)
    setEditTitle(item.title)
    setEditPrice(String(item.priceFcfa))
    setEditSize(item.size ?? '')
    setEditDescription(item.description)
    setEditPhotos([])
    setEditError(null)
  }

  const handleSubmitFinal = async (e: React.FormEvent, id: string) => {
    e.preventDefault()
    if (editBusy) return
    setEditError(null)
    const formData = new FormData()
    formData.set('title', editTitle.trim())
    formData.set('priceFcfa', String(Math.max(1, Number(editPrice) || 0)))
    formData.set('size', editSize.trim())
    formData.set('description', editDescription.trim())
    for (const file of editPhotos) formData.append('photos', file)

    setEditBusy(true)
    const res = await submitFinalListing(id, formData)
    setEditBusy(false)

    if (!res.ok) {
      setEditError(res.error)
      return
    }
    setEditingId(null)
    showToast('Annonce finale envoyée pour publication.')
    router.refresh()
  }

  const handleMarkSent = async (orderId: string) => {
    if (sendingOrderId) return
    setSendingOrderId(orderId)
    const res = await markDeliverySent(orderId)
    setSendingOrderId(null)
    if (!res.ok) {
      showToast(res.error)
      return
    }
    showToast('Remise au coursier confirmée. L’acheteur sera notifié dans 6 h.')
    router.refresh()
  }

  const handleUpdatePayout = async (e: React.FormEvent) => {
    e.preventDefault()
    if (payoutBusy) return
    setPayoutFeedback(null)
    setPayoutBusy(true)
    const res = await updatePayoutDetails({
      mobileMoneyNumber: mobileMoney,
      currentPassword,
    })
    setPayoutBusy(false)
    if (!res.ok) {
      setPayoutFeedback({ ok: false, text: res.error })
      return
    }
    setCurrentPassword('')
    setPayoutFeedback({ ok: true, text: 'Numéro Mobile Money mis à jour.' })
    router.refresh()
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      {/* Carte « Mes revenus vendeur » — Ambiance Nuit (Charte p. 9) */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="relative overflow-hidden rounded-[32px] bg-[#2E1065] p-7 text-white shadow-[0_24px_48px_-20px_rgba(46,16,101,0.5)] lg:col-span-7 animate-ftv-enter">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-16 -right-16 h-56 w-56 rounded-full bg-[#7C3AED]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-10 right-12 h-24 w-24 rounded-full bg-[#9461F5]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-12 left-10 h-36 w-36 rounded-full bg-[#F472B6]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-14 bottom-8 h-12 w-12 rounded-full bg-[#FBCFE8]"
          />

          <div className="relative z-10">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-white">
                <Coins className="h-4 w-4 text-[#FBCFE8]" />
                <span>Mes revenus vendeur</span>
              </span>
              <span className="text-xs font-semibold text-[#FBCFE8]">
                Part vendeur : {100 - commissionRate} % · Commission : {commissionRate} %
              </span>
            </div>

            <div className="mt-6">
              <p className="text-sm text-[#EDE9FE]">Revenus reversés cumulés</p>
              <p className="mt-1 text-4xl font-extrabold tracking-tight tabular-nums">
                {formatFcfa(earnings.paidFcfa)}
              </p>
              <p className="mt-1 text-xs text-[#DDD6FE] tabular-nums">
                En attente de retour acheteur : {formatFcfa(earnings.pendingFcfa)}
              </p>
            </div>

            <div className="mt-6 grid grid-cols-3 gap-3">
              <div className="rounded-2xl bg-[#4C1D95]/85 p-3.5">
                <p className="text-[11px] text-[#EDE9FE]">Vendus</p>
                <p className="mt-1 text-xl font-extrabold tabular-nums">{soldCount}</p>
              </div>
              <div className="rounded-2xl bg-[#4C1D95]/85 p-3.5">
                <p className="text-[11px] text-[#EDE9FE]">En ligne</p>
                <p className="mt-1 text-xl font-extrabold tabular-nums">{onlineCount}</p>
              </div>
              <div className="rounded-2xl bg-[#4C1D95]/85 p-3.5">
                <p className="text-[11px] text-[#EDE9FE]">À expédier</p>
                <p className="mt-1 text-xl font-extrabold tabular-nums">{toShipCount}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Action principale : Proposer un article */}
        <div className="flex flex-col justify-between rounded-[32px] border border-[#E9E2F7] bg-white p-7 shadow-[0_12px_32px_-16px_rgba(46,16,101,0.14)] lg:col-span-5 animate-ftv-enter-delay-1">
          <div>
            <p className="ftv-legende text-[#6D28D9]">Espace vendeur</p>
            <h1 className="mt-1 ftv-titre-1 text-[#2E1065]">Vide ton dressing</h1>
            <p className="mt-2 text-sm leading-relaxed text-[#6B6880]">
              Propose tes articles avec des photos nettes et non retouchées. L’équipe valide chaque
              étape avant publication.
            </p>
          </div>

          <div className="mt-6 space-y-3">
            <button
              type="button"
              onClick={() => setFormOpen((prev) => !prev)}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#7C3AED] px-6 text-[15px] font-bold text-white shadow-[0_12px_28px_-10px_rgba(124,58,237,0.42)] transition hover:bg-[#6D28D9] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Proposer un article à la vente</span>
            </button>
            <a
              href="#politique-de-vente"
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full border border-[#7C3AED] bg-white px-5 text-xs font-bold text-[#6D28D9] hover:bg-[#F3EEFF]"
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
          onSubmit={handleSubmitArticle}
          className="rounded-[32px] border border-[#DDD6FE] bg-white p-6 shadow-sm sm:p-8 animate-ftv-enter"
        >
          <div className="flex items-center justify-between border-b border-[#E9E2F7] pb-4">
            <div>
              <h2 className="ftv-titre-2 text-[#2E1065]">Proposer un article à la vente</h2>
              <p className="text-xs text-[#6B6880]">
                Vêtements lavés, repassés et pliés · Photos face, dos, côtés et aisselles.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="text-xs font-bold text-[#6B6880] hover:text-[#2E1065] cursor-pointer"
            >
              Fermer
            </button>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="sm:col-span-2">
              <label htmlFor="sell-title" className="block text-xs font-bold text-[#2E1065]">
                Nom de l’article
              </label>
              <input
                id="sell-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex. Robe pagne wax"
                className="mt-1.5 h-11 w-full rounded-2xl border border-[#E9E2F7] px-3.5 text-sm text-[#2E1065] focus:border-[#7C3AED] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="sell-cat" className="block text-xs font-bold text-[#2E1065]">
                Catégorie
              </label>
              <select
                id="sell-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-2xl border border-[#E9E2F7] bg-white px-3.5 text-sm text-[#2E1065] focus:border-[#7C3AED] focus:outline-none"
              >
                {categories.map((cat) => (
                  <option key={cat.name} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="sell-cond" className="block text-xs font-bold text-[#2E1065]">
                État
              </label>
              <select
                id="sell-cond"
                value={condition}
                onChange={(e) => setCondition(e.target.value as ArticleCondition)}
                className="mt-1.5 h-11 w-full rounded-2xl border border-[#E9E2F7] bg-white px-3.5 text-sm text-[#2E1065] focus:border-[#7C3AED] focus:outline-none"
              >
                <option value="Neuf">Neuf</option>
                <option value="Seconde main">Seconde main</option>
              </select>
            </div>

            <div>
              <label htmlFor="sell-price" className="block text-xs font-bold text-[#2E1065]">
                Prix souhaité (FCFA)
              </label>
              <input
                id="sell-price"
                type="number"
                min={100}
                step={100}
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-2xl border border-[#E9E2F7] px-3.5 text-sm text-[#2E1065] tabular-nums focus:border-[#7C3AED] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="sell-size" className="block text-xs font-bold text-[#2E1065]">
                Taille (si pertinente)
              </label>
              <input
                id="sell-size"
                type="text"
                value={size}
                onChange={(e) => setSize(e.target.value)}
                placeholder="Ex. M, 39, Unique"
                className="mt-1.5 h-11 w-full rounded-2xl border border-[#E9E2F7] px-3.5 text-sm text-[#2E1065] focus:border-[#7C3AED] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2 rounded-2xl bg-[#F3EEFF] p-3.5">
              <p className="text-xs font-bold text-[#2E1065]">Répartition automatique</p>
              <div className="mt-1.5 flex flex-wrap items-center gap-4 text-xs tabular-nums">
                <span className="font-semibold text-[#6D28D9]">
                  Tu reçois ({split.sellerRatePercent} %) :{' '}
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
            <label htmlFor="sell-desc" className="block text-xs font-bold text-[#2E1065]">
              Description et précisions utiles
            </label>
            <textarea
              id="sell-desc"
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Sois précise : matière, coupe, couleur, défaut éventuel…"
              className="mt-1.5 w-full rounded-2xl border border-[#E9E2F7] p-3.5 text-sm text-[#2E1065] focus:border-[#7C3AED] focus:outline-none"
            />
          </div>

          {submitError && (
            <div role="alert" className="mt-4 rounded-2xl bg-[#FEF2F2] px-4 py-3 text-xs font-semibold text-[#B91C1C]">
              {submitError}
            </div>
          )}

          <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#E9E2F7] bg-white px-5 py-2.5 text-xs font-bold text-[#6D28D9] hover:border-[#7C3AED]">
              <Upload className="h-4 w-4" />
              <span>
                {photos.length > 0
                  ? `${photos.length} photo(s) sélectionnée(s)`
                  : 'Joindre les photos réelles (face, dos, côtés)'}
              </span>
              <input
                type="file"
                accept="image/*"
                multiple
                className="sr-only"
                onChange={(e) => setPhotos(Array.from(e.target.files ?? []))}
              />
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-12 items-center gap-2 rounded-full bg-[#7C3AED] px-7 text-sm font-bold text-white shadow-[0_12px_28px_-10px_rgba(124,58,237,0.42)] hover:bg-[#6D28D9] cursor-pointer disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              <span>{submitting ? 'Envoi…' : 'Soumettre pour validation'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Mes ventes à expédier / en cours */}
      <section className="rounded-[32px] border border-[#E9E2F7] bg-white p-6 sm:p-8">
        <h2 className="ftv-titre-2 text-[#2E1065]">Mes ventes & remises au livreur</h2>
        <p className="mt-1 text-sm text-[#6B6880]">
          Dès qu’un article est vendu, remets le colis au coursier puis clique sur « Livraison envoyée ».
        </p>

        {sales.length === 0 ? (
          <p className="mt-4 text-sm text-[#6B6880]">Aucune vente enregistrée pour le moment.</p>
        ) : (
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {sales.map((sale) => {
              const splitSale = calculateCommissionSplit(sale.priceFcfa, commissionRate)
              const isHighlighted = highlightedOrderId === sale.id
              return (
                <div
                  key={sale.id}
                  className={`rounded-[24px] border bg-white p-4 ${
                    isHighlighted ? 'border-[#7C3AED] ring-2 ring-[#F3EEFF]' : 'border-[#E9E2F7]'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <span className="text-xs font-bold text-[#6D28D9] tabular-nums">
                        Commande #{sale.id}
                      </span>
                      <h3 className="mt-0.5 text-base font-extrabold text-[#2E1065]">
                        {sale.articleTitle}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#6B6880] tabular-nums">
                        Prix : {formatFcfa(sale.priceFcfa)} · Ta part :{' '}
                        <strong className="text-[#7C3AED]">
                          {formatFcfa(splitSale.sellerShareFcfa)}
                        </strong>
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                        sale.payoutStatus === 'Reversement déclenché'
                          ? 'bg-[#ECFDF3] text-[#15803D]'
                          : sale.payoutStatus.startsWith('Suspendu')
                            ? 'bg-[#FEF2F2] text-[#B91C1C]'
                            : 'bg-[#FFF7E6] text-[#B45309]'
                      }`}
                    >
                      {sale.payoutStatus}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-[#6B6880]">Statut : {sale.statusLabel}</span>
                    {sale.statusLabel === 'Payée' && (
                      <button
                        type="button"
                        disabled={sendingOrderId === sale.id}
                        onClick={() => handleMarkSent(sale.id)}
                        className="inline-flex h-10 items-center gap-2 rounded-full bg-[#7C3AED] px-5 text-xs font-bold text-white hover:bg-[#6D28D9] cursor-pointer disabled:opacity-60"
                      >
                        <Truck className="h-4 w-4" />
                        <span>
                          {sendingOrderId === sale.id ? 'Envoi…' : 'Livraison envoyée'}
                        </span>
                      </button>
                    )}
                    {sale.statusLabel === 'Remise au livreur' && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F3EEFF] px-3 py-1.5 text-xs font-semibold text-[#6D28D9]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Colis remis au coursier</span>
                      </span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* Mes articles soumis & double validation */}
      <section className="rounded-[32px] border border-[#E9E2F7] bg-white p-6 sm:p-8">
        <h2 className="ftv-titre-2 text-[#2E1065]">Mes articles et leur statut</h2>
        <p className="mt-1 text-sm text-[#6B6880]">
          Étapes : En attente de validation → Accepté (envoi annonce finale) → Publié.
        </p>

        {submissions.length === 0 ? (
          <p className="mt-4 text-sm text-[#6B6880]">Tu n’as encore proposé aucun article.</p>
        ) : (
          <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {submissions.map((item) => {
              const itemSplit = calculateCommissionSplit(item.priceFcfa, commissionRate)
              const canSubmitFinal =
                item.status === 'Accepté' ||
                (item.status === 'En attente de validation' && Boolean(item.adminFeedback))
              const isHighlighted = highlightedArticleId === item.id

              return (
                <div
                  key={item.id}
                  className={`flex flex-col justify-between rounded-[24px] border bg-white p-4 ${
                    isHighlighted ? 'border-[#7C3AED] ring-2 ring-[#F3EEFF]' : 'border-[#E9E2F7]'
                  }`}
                >
                  <div>
                    <div className="flex items-start gap-3.5">
                      <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-[10px] bg-[#F3EEFF]">
                        <Image
                          src={item.image || '/images/articles/chemise-lin.jpg'}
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
                                ? 'bg-[#ECFDF3] text-[#15803D]'
                                : item.status === 'Refusé'
                                  ? 'bg-[#FEF2F2] text-[#B91C1C]'
                                  : 'bg-[#FFF7E6] text-[#B45309]'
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
                      <div className="mt-3 rounded-2xl bg-[#FDF2F8] p-3 text-xs text-[#2E1065]">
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

                    {canSubmitFinal && editingId !== item.id && (
                      <button
                        type="button"
                        onClick={() => startEditing(item)}
                        className="mt-3 inline-flex h-10 w-full items-center justify-center rounded-full border border-[#7C3AED] bg-white px-4 text-xs font-bold text-[#6D28D9] hover:bg-[#F3EEFF] cursor-pointer"
                      >
                        {item.status === 'Accepté'
                          ? 'Envoyer l’annonce finale'
                          : 'Compléter l’annonce'}
                      </button>
                    )}

                    {editingId === item.id && (
                      <form
                        onSubmit={(e) => handleSubmitFinal(e, item.id)}
                        className="mt-3 space-y-2.5 rounded-2xl border border-[#DDD6FE] bg-[#FAF9FC] p-3"
                      >
                        <input
                          type="text"
                          required
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          placeholder="Titre définitif"
                          className="h-9 w-full rounded-xl border border-[#E9E2F7] bg-white px-3 text-xs text-[#2E1065]"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="number"
                            min={100}
                            required
                            value={editPrice}
                            onChange={(e) => setEditPrice(e.target.value)}
                            className="h-9 w-full rounded-xl border border-[#E9E2F7] bg-white px-3 text-xs text-[#2E1065]"
                          />
                          <input
                            type="text"
                            value={editSize}
                            onChange={(e) => setEditSize(e.target.value)}
                            placeholder="Taille"
                            className="h-9 w-full rounded-xl border border-[#E9E2F7] bg-white px-3 text-xs text-[#2E1065]"
                          />
                        </div>
                        <textarea
                          rows={2}
                          required
                          value={editDescription}
                          onChange={(e) => setEditDescription(e.target.value)}
                          className="w-full rounded-xl border border-[#E9E2F7] bg-white p-2 text-xs text-[#2E1065]"
                        />
                        <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-bold text-[#6D28D9]">
                          <Upload className="h-3.5 w-3.5" />
                          <span>
                            {editPhotos.length > 0
                              ? `${editPhotos.length} nouvelle(s) photo(s)`
                              : 'Remplacer les photos (optionnel)'}
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            multiple
                            className="sr-only"
                            onChange={(e) => setEditPhotos(Array.from(e.target.files ?? []))}
                          />
                        </label>
                        {editError && <p className="text-[11px] font-semibold text-[#B91C1C]">{editError}</p>}
                        <div className="flex gap-2">
                          <button
                            type="submit"
                            disabled={editBusy}
                            className="h-9 flex-1 rounded-full bg-[#7C3AED] text-xs font-bold text-white hover:bg-[#6D28D9] cursor-pointer disabled:opacity-60"
                          >
                            {editBusy ? 'Envoi…' : 'Envoyer'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="h-9 rounded-full px-3 text-xs font-semibold text-[#6B6880] cursor-pointer"
                          >
                            Annuler
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* Coordonnées de reversement Mobile Money (CDC §9 — protégé par mot de passe) */}
      <section className="rounded-[32px] border border-[#E9E2F7] bg-white p-6 sm:p-8">
        <div className="flex items-center gap-2">
          <Lock className="h-5 w-5 text-[#7C3AED]" />
          <h2 className="ftv-titre-2 text-[#2E1065]">Coordonnées de reversement</h2>
        </div>
        <p className="mt-1 text-sm text-[#6B6880]">
          Numéro Mobile Money sur lequel tes ventes validées sont reversées. La modification exige
          ton mot de passe actuel.
        </p>

        <form onSubmit={handleUpdatePayout} className="mt-5 grid gap-4 sm:grid-cols-3 sm:items-end">
          <div>
            <label htmlFor="payout-mm" className="block text-xs font-bold text-[#2E1065]">
              Numéro Mobile Money
            </label>
            <input
              id="payout-mm"
              type="tel"
              required
              value={mobileMoney}
              onChange={(e) => setMobileMoney(e.target.value)}
              placeholder="+229 97 00 00 00"
              className="mt-1.5 h-11 w-full rounded-2xl border border-[#E9E2F7] px-3.5 text-sm text-[#2E1065] focus:border-[#7C3AED] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="payout-pwd" className="block text-xs font-bold text-[#2E1065]">
              Mot de passe actuel
            </label>
            <input
              id="payout-pwd"
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1.5 h-11 w-full rounded-2xl border border-[#E9E2F7] px-3.5 text-sm text-[#2E1065] focus:border-[#7C3AED] focus:outline-none"
            />
          </div>
          <div>
            <button
              type="submit"
              disabled={payoutBusy}
              className="h-11 w-full rounded-full border border-[#7C3AED] bg-white px-5 text-xs font-bold text-[#6D28D9] transition hover:bg-[#F3EEFF] cursor-pointer disabled:opacity-60 sm:w-auto"
            >
              {payoutBusy ? 'Vérification…' : 'Enregistrer le numéro'}
            </button>
          </div>
        </form>
        {payoutFeedback && (
          <p
            className={`mt-3 text-xs font-semibold ${
              payoutFeedback.ok ? 'text-[#15803D]' : 'text-[#B91C1C]'
            }`}
          >
            {payoutFeedback.text}
          </p>
        )}
      </section>

      {/* Rubrique dédiée « Politique de vente » (CDC §10) */}
      <section
        id="politique-de-vente"
        className="rounded-[32px] border border-[#E9E2F7] bg-[#F3EEFF] p-6 sm:p-8"
      >
        <div className="flex items-center gap-2.5">
          <FileText className="h-5 w-5 text-[#7C3AED]" />
          <h2 className="ftv-titre-2 text-[#2E1065]">Politique de vente</h2>
        </div>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#6B6880]">
          Conditions destinées aux vendeurs qui souhaitent proposer leurs articles sur Footoovine.
          Après examen et double validation, les articles retenus sont publiés sur la plateforme.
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
              Tu prépares tes photos sans retouche : avant, arrière, côtés et détails utiles
              (notamment les aisselles pour les vêtements).
            </p>
          </div>
          <div className="rounded-2xl bg-white p-4">
            <h3 className="text-sm font-bold text-[#2E1065]">
              Commission ({commissionRate} % / {100 - commissionRate} %)
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#6B6880]">
              Sur un article à 5 000 FCFA (taux de référence 30 %), Footoovine perçoit 1 500 FCFA
              et tu reçois 3 500 FCFA. Frais de livraison séparés à la charge de l’acheteur.
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
