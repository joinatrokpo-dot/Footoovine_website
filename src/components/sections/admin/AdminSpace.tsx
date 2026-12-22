'use client'

import {
  AlertCircle,
  Check,
  Coins,
  ExternalLink,
  FolderPlus,
  MessageSquarePlus,
  Package,
  Percent,
  ShieldCheck,
  X,
} from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useMemo, useRef, useState } from 'react'

import type { AdminPermission } from '@/access/isAdmin'
import { OrderDelivery } from '@/components/sections/admin/OrderDelivery'
import { ActionsHistory } from '@/components/sections/admin/ActionsHistory'
import { ContractsList } from '@/components/sections/admin/ContractsList'
import { PepitesPicker } from '@/components/sections/admin/PepitesPicker'
import { PayoutsDue } from '@/components/sections/admin/PayoutsDue'
import { AdminOverview } from '@/components/sections/admin/AdminOverview'
import type { OwnerTrends } from '@/components/sections/admin/OwnerTrends'
import { useFootoovine } from '@/context/FootoovineContext'
import {
  cancelUnavailableOrder,
  markReportHandled,
  resolveClaim,
  reviewSubmission,
  updateSettings,
  upsertCategory,
} from '@/lib/actions/admin'
import type { AdminActionRow, AdminOrder, OrderFilter, PayoutDue, PendingSubmission } from '@/lib/data/admin'
import type { PendingIdentity } from '@/lib/identity'
import type { SellerContract } from '@/lib/sellerAgreement'
import {
  calculateCommissionSplit,
  type CatalogArticle,
  formatFcfa,
  payoutLabel,
} from '@/lib/prototype-data'

type OpenClaim = {
  id: string
  orderId: string
  orderNumber: string
  type: 'reclamation' | 'non_reception'
  motif?: string
  description: string
  photos: string[]
  createdAt: string
}

type SellerReport = {
  id: string
  articleId: string
  articleTitle: string
  image: string
  sellerLabel: string
  reason: string
  details?: string
  status: 'ouvert' | 'traité'
  createdAt: string
}

type AdminFinance = {
  salesFcfa: number
  commissionsFcfa: number
  refundsFcfa: number
  toPayFcfa: number
  paidFcfa: number
}

interface AdminSpaceProps {
  permissions: AdminPermission[]
  submissions: PendingSubmission[]
  identities?: PendingIdentity[]
  orders: AdminOrder[]
  claims: OpenClaim[]
  reports: SellerReport[]
  finance: AdminFinance | null
  payoutsDue: PayoutDue[]
  trends?: OwnerTrends | null
  categories: { id?: string; name: string; hasSize: boolean }[]
  commissionRate: number
  publishedArticles?: CatalogArticle[]
  pepites?: string[]
  contracts?: SellerContract[]
  actions?: AdminActionRow[]
}

type SectionKey = 'overview' | 'articles' | 'pepites' | 'contrats' | 'commandes' | 'reclamations' | 'a_payer' | 'reglages' | 'historique'

export function AdminSpace({
  permissions,
  submissions,
  identities = [],
  orders,
  claims,
  reports,
  finance,
  payoutsDue,
  trends = null,
  categories,
  commissionRate: initialCommissionRate,
  publishedArticles = [],
  pepites = [],
  contracts = [],
  actions = [],
}: AdminSpaceProps) {
  const router = useRouter()
  const { showToast } = useFootoovine()
  const has = (p: AdminPermission) => permissions.includes(p)
  const openReportsCount = reports.filter((r) => r.status === 'ouvert').length

  const navItems: { key: SectionKey; label: string; count?: number; visible: boolean }[] = [
    { key: 'overview', label: 'Vue d’ensemble', visible: true },
    { key: 'articles', label: 'Articles à valider', count: submissions.length, visible: has('articles') },
    { key: 'pepites', label: 'Pépites du mois', visible: has('articles') },
    { key: 'contrats', label: 'Contrats', count: contracts.length, visible: has('articles') },
    { key: 'commandes', label: 'Commandes', count: orders.length, visible: has('commandes') },
    {
      key: 'reclamations',
      label: 'Réclamations & alertes',
      count: claims.length + openReportsCount,
      visible: has('reclamations') || has('articles'),
    },
    { key: 'a_payer', label: 'À payer', count: payoutsDue.filter((p) => !p.test).length, visible: has('reversements') },
    {
      key: 'reglages',
      label: 'Commission & catégories',
      visible: has('reglages') || has('categories') || has('reversements'),
    },
    { key: 'historique', label: 'Historique', visible: has('comptes') },
  ]

  // The open tab lives in the address, so a link or a notification can point at « Commandes ».
  const asked = useSearchParams().get('section')
  const section = navItems.find((i) => i.visible && i.key === asked)?.key ?? 'overview'
  const setSection = (key: SectionKey) => window.history.replaceState(null, '', `/admin?section=${key}`)
  const [orderFilter, setOrderFilter] = useState<OrderFilter>('toutes')
  const [confirmingCancelOrderId, setConfirmingCancelOrderId] = useState<string | null>(null)
  const [feedbackById, setFeedbackById] = useState<Record<string, string>>({})
  const [claimNoteById, setClaimNoteById] = useState<Record<string, string>>({})
  const [commissionRate, setCommissionRate] = useState(initialCommissionRate)
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null)
  const [newCategoryName, setNewCategoryName] = useState('')
  const [newCategoryHasSize, setNewCategoryHasSize] = useState(false)
  const [busy, setBusy] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const busyRef = useRef(false)

  const filteredOrders = useMemo(() => {
    if (orderFilter === 'a_remettre') return orders.filter((o) => o.statusLabel === 'Payée')
    if (orderFilter === 'en_livraison')
      return orders.filter(
        (o) =>
          o.statusLabel === 'Remise au livreur' && o.payoutStatus === 'En attente du retour',
      )
    if (orderFilter === 'suspendues')
      return orders.filter((o) => o.payoutStatus.startsWith('Suspendu'))
    return orders
  }, [orderFilter, orders])

  const exampleSplit = calculateCommissionSplit(5000, commissionRate)

  const runAction = async (fn: () => Promise<{ ok: boolean; error?: string }>, okToast: string) => {
    if (busyRef.current) return
    busyRef.current = true
    setErrorMsg(null)
    setBusy(true)
    try {
      const res = await fn()
      if (!res.ok) {
        setErrorMsg(res.error || 'Action impossible.')
        return
      }
      showToast(okToast)
      router.refresh()
    } catch {
      setErrorMsg('Action non confirmée. Recharge la page avant de réessayer.')
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Conteneur principal fidèle à la Charte p. 12 : barre latérale sombre violet-900 + contenu clair */}
      <div className="overflow-hidden rounded-[32px] border border-[#DCD6E3] bg-white shadow-[0_12px_32px_-16px_rgba(30,26,36,0.16)] lg:flex">
        {/* Barre latérale sombre violet-900 */}
        <aside className="flex flex-col justify-between bg-[#1E1A24] p-6 text-white lg:w-64 lg:shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[#D98FA6]" />
              <span className="text-base font-extrabold tracking-tight">Footoovine admin</span>
            </div>

            <nav aria-label="Sections administration" className="mt-6 flex flex-wrap gap-1.5 lg:flex-col">
              {navItems
                .filter((i) => i.visible)
                .map((item) => {
                  const active = section === item.key
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setSection(item.key)}
                      className={`flex min-h-11 items-center justify-between rounded-2xl px-4 py-2.5 text-left text-xs font-bold transition cursor-pointer ${
                        active
                          ? 'bg-[#4B4163] text-white'
                          : 'text-[#EEEAF4] hover:bg-[#3A3150]'
                      }`}
                    >
                      <span>{item.label}</span>
                      {typeof item.count === 'number' && (
                        <span className="ml-2 rounded-full bg-white/15 px-2 py-0.5 text-[11px] tabular-nums">
                          {item.count}
                        </span>
                      )}
                    </button>
                  )
                })}
            </nav>
          </div>

          {/* /cms is reserved to the main admin (Users access.admin). */}
          {has('comptes') && (
            <div className="mt-6 border-t border-white/15 pt-4">
              <Link
                href="/cms"
                className="inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold text-[#DCD6E3] hover:text-white"
              >
                <span>Secours technique (/cms)</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </aside>

        {/* Contenu principal */}
        <div className="flex-1 space-y-6 bg-[#F4F1F6] p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="ftv-titre-1 text-[#1E1A24]">Modération et pilotage</h1>
          </div>

          {errorMsg && (
            <div role="alert" className="rounded-2xl bg-[#FEF2F2] px-4 py-3 text-xs font-semibold text-[#B91C1C]">
              {errorMsg}
            </div>
          )}

          {section === 'overview' && (
            <AdminOverview
              permissions={permissions}
              submissions={submissions}
              identities={identities}
              orders={orders}
              claims={claims}
              reports={reports}
              finance={finance}
              trends={trends}
              busy={busy}
              onNavigate={setSection}
              onRunAction={runAction}
            />
          )}

          {/* Section Articles à valider */}
          {section === 'articles' && has('articles') && (
            <section className="rounded-[24px] border border-[#DCD6E3] bg-white p-6">
              <h2 className="ftv-titre-2 text-[#1E1A24]">Articles à valider et publier</h2>
              <p className="mt-1 text-xs text-[#6B6573]">
                1re étape (initiale) : Accepter, demander un complément ou refuser. 2e étape
                (finale) : Publier au catalogue.
              </p>

              {submissions.length === 0 ? (
                <p className="mt-4 text-sm text-[#6B6573]">Rien à traiter, tout est à jour.</p>
              ) : (
                <div className="mt-5 space-y-4">
                  {submissions.map((sub) => (
                    <div
                      key={sub.id}
                      className="flex flex-col gap-4 rounded-2xl border border-[#DCD6E3] p-4 lg:flex-row lg:items-center lg:justify-between"
                    >
                      <div className="flex items-start gap-4">
                        <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-[10px] bg-[#EEEAF4]">
                          <Image
                            src={sub.image || '/images/articles/chemise-bleue.jpg'}
                            alt={sub.title}
                            fill
                            unoptimized
                            sizes="64px"
                            className="object-cover"
                          />
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-extrabold text-[#1E1A24]">{sub.title}</h3>
                            <span className="rounded-full bg-[#FFF7E6] px-2.5 py-0.5 text-[11px] font-bold text-[#B45309]">
                              Étape {sub.reviewStage}
                            </span>
                            {sub.sellerLabel && (
                              <span className="text-xs text-[#6B6573]">par {sub.sellerLabel}</span>
                            )}
                          </div>
                          <p className="mt-1 text-xs text-[#6B6573] tabular-nums">
                            {sub.category} · {sub.condition} ·{' '}
                            <strong className="text-[#4B4163]">{formatFcfa(sub.priceFcfa)}</strong>
                          </p>
                          <p className="mt-1 text-xs text-[#6B6573]">{sub.description}</p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <label htmlFor={`admin-feedback-${sub.id}`} className="sr-only">
                          Précision ou motif pour {sub.title}
                        </label>
                        <input
                          id={`admin-feedback-${sub.id}`}
                          type="text"
                          value={feedbackById[sub.id] ?? ''}
                          onChange={(e) =>
                            setFeedbackById((prev) => ({ ...prev, [sub.id]: e.target.value }))
                          }
                          className="h-11 min-w-44 flex-1 rounded-2xl border border-[#DCD6E3] px-3 text-xs text-[#1E1A24] focus:border-[#4B4163] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4B4163]/40 sm:w-52 sm:flex-none"
                        />
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            runAction(
                              () =>
                                reviewSubmission(
                                  sub.id,
                                  'complement',
                                  feedbackById[sub.id]?.trim() ||
                                    'Merci de renvoyer une photo nette du dos.',
                                ),
                              'Demande de complément envoyée au vendeur.',
                            )
                          }
                          className="inline-flex h-11 items-center gap-1 rounded-full border border-[#DCD6E3] bg-white px-3.5 text-xs font-bold text-[#4B4163] hover:border-[#4B4163] cursor-pointer disabled:opacity-60"
                        >
                          <MessageSquarePlus className="h-3.5 w-3.5" />
                          <span>Complément</span>
                        </button>

                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            runAction(
                              () =>
                                reviewSubmission(
                                  sub.id,
                                  sub.reviewStage === 'finale' ? 'publier' : 'accepter',
                                  feedbackById[sub.id]?.trim(),
                                ),
                              sub.reviewStage === 'finale'
                                ? 'Article publié au catalogue.'
                                : 'Article accepté (1re validation).',
                            )
                          }
                          className="inline-flex h-11 items-center gap-1 rounded-full bg-[#4B4163] px-4 text-xs font-bold text-white hover:bg-[#4B4163] cursor-pointer disabled:opacity-60"
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>
                            {sub.reviewStage === 'finale' ? 'Publier' : 'Accepter'}
                          </span>
                        </button>

                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            runAction(
                              () =>
                                reviewSubmission(
                                  sub.id,
                                  'refuser',
                                  feedbackById[sub.id]?.trim() ||
                                    'Article non conforme aux critères.',
                                ),
                              'Article refusé.',
                            )
                          }
                          className="inline-flex h-11 items-center gap-1 rounded-full border border-[#F2C4D2] bg-[#F7E6EC] px-3.5 text-xs font-bold text-[#9A4864] hover:border-[#9A4864] cursor-pointer disabled:opacity-60"
                        >
                          <X className="h-3.5 w-3.5" />
                          <span>Refuser</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Section Commandes */}
          {section === 'commandes' && has('commandes') && (
            <section className="rounded-[24px] border border-[#DCD6E3] bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Package className="h-5 w-5 text-[#4B4163]" />
                  <h2 className="ftv-titre-2 text-[#1E1A24]">Commandes</h2>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      ['toutes', 'Toutes'],
                      ['a_remettre', 'À remettre'],
                      ['en_livraison', 'En livraison'],
                      ['suspendues', 'Suspendues'],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setOrderFilter(key)}
                      className={`min-h-11 rounded-full px-3.5 py-2 text-xs font-bold cursor-pointer ${
                        orderFilter === key
                          ? 'bg-[#1E1A24] text-white'
                          : 'bg-[#EEEAF4] text-[#4B4163]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {filteredOrders.length === 0 ? (
                <p className="mt-4 text-sm text-[#6B6573]">Rien à traiter, tout est à jour.</p>
              ) : (
                <div className="mt-4 space-y-3">
                  {filteredOrders.map((order) => (
                    <div
                      key={order.id}
                      data-testid={`commande-${order.id}`}
                      className="flex flex-col gap-3 rounded-2xl border border-[#DCD6E3] p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold text-[#4B4163] tabular-nums">
                            {order.number || `#${order.id}`}
                          </span>
                          <span className="text-sm font-extrabold text-[#1E1A24]">
                            {order.articleTitle}
                          </span>
                          <span className="rounded-full bg-[#EEEAF4] px-2.5 py-0.5 text-[11px] font-bold text-[#4B4163]">
                            {order.statusLabel}
                          </span>
                          <span className="rounded-full bg-[#FFF7E6] px-2.5 py-0.5 text-[11px] font-bold text-[#B45309]">
                            {payoutLabel(order.payoutStatus)}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#6B6573] tabular-nums">
                          {order.buyerName} ← {order.sellerLabel} · Article{' '}
                          <strong className="text-[#4B4163]">{formatFcfa(order.priceFcfa)}</strong>
                        </p>
                        <OrderDelivery order={order} />
                      </div>

                      {order.statusLabel !== 'Annulée' &&
                        order.payoutStatus !== 'Reversement déclenché' &&
                        (confirmingCancelOrderId === order.id ? (
                          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#F2C4D2] bg-[#F7E6EC] px-3 py-2">
                            <span className="text-xs font-semibold text-[#1E1A24]">
                              Confirmer annulation & remboursement ?
                            </span>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={async () => {
                                await runAction(
                                  () => cancelUnavailableOrder(order.id),
                                  'Commande annulée et client(e) remboursé(e) intégralement.',
                                )
                                setConfirmingCancelOrderId(null)
                              }}
                              className="h-11 rounded-full bg-[#4B4163] px-4 text-xs font-bold text-white hover:bg-[#4B4163] cursor-pointer disabled:opacity-60"
                            >
                              Confirmer
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => setConfirmingCancelOrderId(null)}
                              className="h-11 rounded-full border border-[#DCD6E3] bg-white px-4 text-xs font-semibold text-[#6B6573] hover:text-[#1E1A24] cursor-pointer"
                            >
                              Annuler
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => setConfirmingCancelOrderId(order.id)}
                            className="min-h-11 shrink-0 rounded-full border border-[#F2C4D2] bg-[#F7E6EC] px-4 py-2 text-xs font-bold text-[#9A4864] hover:border-[#9A4864] cursor-pointer disabled:opacity-60"
                          >
                            Article indisponible : annuler et rembourser
                          </button>
                        ))}
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Section Réclamations, alertes non-réception et signalements vendeur */}
          {section === 'reclamations' && (has('reclamations') || has('articles')) && (
            <div className="space-y-6">
              {has('reclamations') && (
                <section className="rounded-[24px] border border-[#DCD6E3] bg-white p-6">
                  <h2 className="ftv-titre-2 text-[#1E1A24]">Réclamations & non-réceptions ouvertes</h2>
                  {claims.length === 0 ? (
                    <p className="mt-3 text-sm text-[#6B6573]">Rien à traiter, tout est à jour.</p>
                  ) : (
                    <div className="mt-4 space-y-4">
                      {claims.map((c) => (
                        <div key={c.id} className="rounded-2xl border border-[#F2C4D2] bg-[#F7E6EC]/60 p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#4B4163]">
                              {c.orderNumber || `Commande #${c.orderId}`}
                            </span>
                            <span className="rounded-full bg-[#FEF2F2] px-3 py-0.5 text-[11px] font-bold text-[#B91C1C]">
                              {c.type === 'non_reception' ? 'Alerte non-réception' : c.motif}
                            </span>
                          </div>
                          <p className="mt-2 text-sm text-[#1E1A24]">{c.description}</p>

                          {c.photos.length > 0 && (
                            <div className="mt-3 flex flex-wrap gap-2">
                              {c.photos.map((url) => (
                                <a
                                  key={url}
                                  href={url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="relative h-16 w-16 overflow-hidden rounded-[10px] border border-[#DCD6E3]"
                                >
                                  <Image src={url} alt="Preuve réclamation" fill unoptimized sizes="64px" className="object-cover" />
                                </a>
                              ))}
                            </div>
                          )}

                          <div className="mt-4 flex flex-wrap items-center gap-2">
                            <label htmlFor={`admin-claim-note-${c.id}`} className="sr-only">
                              Note de résolution pour {c.orderNumber || `Commande #${c.orderId}`}
                            </label>
                            <input
                              id={`admin-claim-note-${c.id}`}
                              type="text"
                              value={claimNoteById[c.id] ?? ''}
                              onChange={(e) =>
                                setClaimNoteById((prev) => ({ ...prev, [c.id]: e.target.value }))
                              }
                              className="h-11 w-full min-w-0 rounded-2xl border border-[#DCD6E3] bg-white px-3 text-xs text-[#1E1A24] sm:min-w-52 sm:flex-1"
                            />
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                runAction(
                                  () => resolveClaim(c.id, 'reversement', claimNoteById[c.id]),
                                  'Réclamation clôturée : vendeur(se) à payer.',
                                )
                              }
                              className="h-11 rounded-full bg-[#4B4163] px-4 text-xs font-bold text-white hover:bg-[#4B4163] cursor-pointer disabled:opacity-60"
                            >
                              Payer le/la vendeur(se)
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                runAction(
                                  () => resolveClaim(c.id, 'remboursement', claimNoteById[c.id]),
                                  'Réclamation clôturée : client(e) remboursé(e).',
                                )
                              }
                              className="h-11 rounded-full border border-[#4B4163] bg-white px-4 text-xs font-bold text-[#4B4163] hover:bg-[#EEEAF4] cursor-pointer disabled:opacity-60"
                            >
                              Rembourser le/la client(e)
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )}

              {has('articles') && (
                <section className="rounded-[24px] border border-[#DCD6E3] bg-white p-6">
                  <h2 className="ftv-titre-2 text-[#1E1A24]">Signalements d’annonces / vendeurs</h2>
                  {reports.length === 0 ? (
                    <p className="mt-3 text-sm text-[#6B6573]">Rien à traiter, tout est à jour.</p>
                  ) : (
                    <div className="mt-4 space-y-3">
                      {reports.map((rep) => (
                        <div
                          key={rep.id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DCD6E3] p-4"
                        >
                          <div className="flex items-start gap-3">
                            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#9A4864]" />
                            <div>
                              <p className="text-sm font-bold text-[#1E1A24]">
                                {rep.articleTitle} ({rep.sellerLabel})
                              </p>
                              <p className="mt-0.5 text-xs text-[#6B6573]">{rep.reason}</p>
                              {rep.details && (
                                <p className="mt-0.5 text-xs text-[#6B6573]">{rep.details}</p>
                              )}
                            </div>
                          </div>
                          {rep.status === 'ouvert' ? (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                runAction(
                                  () => markReportHandled(rep.id),
                                  'Signalement marqué comme traité.',
                                )
                              }
                              className="h-11 rounded-full border border-[#4B4163] bg-white px-4 text-xs font-bold text-[#4B4163] hover:bg-[#EEEAF4] cursor-pointer"
                            >
                              Marquer comme traité
                            </button>
                          ) : (
                            <span className="rounded-full bg-[#ECFDF3] px-3 py-1 text-xs font-bold text-[#15803D]">
                              Traité
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )}
            </div>
          )}

          {section === 'pepites' && has('articles') && (
            <PepitesPicker articles={publishedArticles} chosen={pepites} busy={busy} onRunAction={runAction} />
          )}

          {section === 'contrats' && has('articles') && <ContractsList contracts={contracts} />}

          {section === 'historique' && has('comptes') && <ActionsHistory actions={actions} />}

          {section === 'a_payer' && has('reversements') && (
            <PayoutsDue payouts={payoutsDue} busy={busy} onRunAction={runAction} />
          )}

          {/* Section Commission, catégories & finances */}
          {section === 'reglages' && (
            <div className="space-y-6">
              {has('reversements') && finance && (
                <section className="rounded-[24px] border border-[#DCD6E3] bg-white p-6">
                  <div className="flex items-center gap-2">
                    <Coins className="h-5 w-5 text-[#4B4163]" />
                    <h2 className="ftv-titre-2 text-[#1E1A24]">Synthèse financière</h2>
                  </div>
                  <div className="mt-4 grid gap-3 sm:grid-cols-5">
                    <div className="rounded-2xl bg-[#F4F1F6] p-3.5">
                      <p className="text-[11px] text-[#6B6573]">Ventes brutes</p>
                      <p className="mt-1 text-base font-extrabold text-[#1E1A24] tabular-nums">
                        {formatFcfa(finance.salesFcfa)}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-[#EEEAF4] p-3.5">
                      <p className="text-[11px] text-[#4B4163]">Commissions</p>
                      <p className="mt-1 text-base font-extrabold text-[#4B4163] tabular-nums">
                        {formatFcfa(finance.commissionsFcfa)}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-[#F4F1F6] p-3.5">
                      <p className="text-[11px] text-[#6B6573]">À reverser</p>
                      <p className="mt-1 text-base font-extrabold text-[#1E1A24] tabular-nums">
                        {formatFcfa(finance.toPayFcfa)}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-[#ECFDF3] p-3.5">
                      <p className="text-[11px] text-[#15803D]">Déjà reversé</p>
                      <p className="mt-1 text-base font-extrabold text-[#15803D] tabular-nums">
                        {formatFcfa(finance.paidFcfa)}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-[#FEF2F2] p-3.5">
                      <p className="text-[11px] text-[#B91C1C]">Remboursements</p>
                      <p className="mt-1 text-base font-extrabold text-[#B91C1C] tabular-nums">
                        {formatFcfa(finance.refundsFcfa)}
                      </p>
                    </div>
                  </div>
                </section>
              )}

              {has('reglages') && (
                <section className="rounded-[24px] border border-[#DCD6E3] bg-white p-6">
                  <div className="flex items-center gap-2">
                    <Percent className="h-5 w-5 text-[#4B4163]" />
                    <h2 className="ftv-titre-2 text-[#1E1A24]">
                      Commission
                    </h2>
                  </div>

                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="admin-comm" className="block text-xs font-bold text-[#1E1A24]">
                        Taux de commission (%)
                      </label>
                      <div className="mt-2 flex items-center gap-3">
                        <input
                          id="admin-comm"
                          type="range"
                          min={0}
                          max={60}
                          value={commissionRate}
                          onChange={(e) => setCommissionRate(Number(e.target.value))}
                          className="h-2 flex-1 cursor-pointer accent-[#4B4163]"
                        />
                        <label htmlFor="admin-comm-num" className="sr-only">
                          Taux de commission exact en pourcentage
                        </label>
                        <input
                          id="admin-comm-num"
                          type="number"
                          min={0}
                          max={100}
                          value={commissionRate}
                          onChange={(e) => setCommissionRate(Number(e.target.value) || 0)}
                          className="h-11 w-20 rounded-xl border border-[#DCD6E3] px-2 text-center text-sm font-bold text-[#1E1A24] tabular-nums"
                        />
                      </div>
                      <p className="mt-2 text-xs text-[#6B6573] tabular-nums">
                        Sur 5 000 FCFA : commission{' '}
                        <strong className="text-[#4B4163]">
                          {formatFcfa(exampleSplit.commissionFcfa)}
                        </strong>{' '}
                        · vendeur{' '}
                        <strong className="text-[#1E1A24]">
                          {formatFcfa(exampleSplit.sellerShareFcfa)}
                        </strong>
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      runAction(
                        () => updateSettings({ commissionRate }),
                        'Réglages enregistrés.',
                      )
                    }
                    className="mt-5 h-11 rounded-full bg-[#4B4163] px-6 text-xs font-bold text-white hover:bg-[#4B4163] cursor-pointer disabled:opacity-60"
                  >
                    {busy ? 'Enregistrement…' : 'Enregistrer les réglages'}
                  </button>
                </section>
              )}

              {has('categories') && (
                <section className="rounded-[24px] border border-[#DCD6E3] bg-white p-6">
                  <div className="flex items-center gap-2">
                    <FolderPlus className="h-5 w-5 text-[#4B4163]" />
                    <h2 className="ftv-titre-2 text-[#1E1A24]">Catégories du catalogue</h2>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {categories.map((c) =>
                      c.id ? (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            setEditingCategoryId(c.id!)
                            setNewCategoryName(c.name)
                            setNewCategoryHasSize(c.hasSize)
                          }}
                          title="Cliquer pour modifier cette catégorie"
                          className={`min-h-11 rounded-full px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                            editingCategoryId === c.id
                              ? 'bg-[#1E1A24] text-white'
                              : 'bg-[#EEEAF4] text-[#4B4163] hover:bg-[#EEEAF4]'
                          }`}
                        >
                          {c.name}
                          {c.hasSize ? ' (avec taille)' : ''}
                        </button>
                      ) : (
                        <span
                          key={c.name}
                          className="rounded-full bg-[#EEEAF4] px-3.5 py-1.5 text-xs font-bold text-[#4B4163]"
                        >
                          {c.name}
                          {c.hasSize ? ' (avec taille)' : ''}
                        </span>
                      ),
                    )}
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault()
                      if (!newCategoryName.trim()) return
                      const isEditing = Boolean(editingCategoryId)
                      void runAction(async () => {
                        const res = await upsertCategory({
                          id: editingCategoryId ?? undefined,
                          name: newCategoryName.trim(),
                          hasSize: newCategoryHasSize,
                        })
                        if (res.ok) {
                          setEditingCategoryId(null)
                          setNewCategoryName('')
                          setNewCategoryHasSize(false)
                        }
                        return res
                      }, isEditing ? 'Catégorie modifiée.' : 'Catégorie ajoutée.')
                    }}
                    className="mt-5 flex flex-wrap items-end gap-3"
                  >
                    <div>
                      <label htmlFor="admin-cat-name" className="block text-xs font-bold text-[#1E1A24]">
                        {editingCategoryId ? 'Modifier la catégorie' : 'Nouvelle catégorie'}
                      </label>
                      <input
                        id="admin-cat-name"
                        type="text"
                        required
                        value={newCategoryName}
                        onChange={(e) => setNewCategoryName(e.target.value)}
                        className="mt-1.5 h-11 min-w-52 rounded-2xl border border-[#DCD6E3] px-3.5 text-sm text-[#1E1A24]"
                      />
                    </div>
                    <label
                      htmlFor="admin-cat-has-size"
                      className="inline-flex h-11 items-center gap-2 text-xs font-semibold text-[#1E1A24]"
                    >
                      <input
                        id="admin-cat-has-size"
                        type="checkbox"
                        checked={newCategoryHasSize}
                        onChange={(e) => setNewCategoryHasSize(e.target.checked)}
                        className="accent-[#4B4163]"
                      />
                      <span>A une taille</span>
                    </label>
                    <button
                      type="submit"
                      disabled={busy}
                      className="h-11 rounded-full border border-[#4B4163] bg-white px-5 text-xs font-bold text-[#4B4163] hover:bg-[#EEEAF4] cursor-pointer disabled:opacity-60"
                    >
                      {busy ? 'Envoi…' : editingCategoryId ? 'Enregistrer' : 'Ajouter'}
                    </button>
                    {editingCategoryId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCategoryId(null)
                          setNewCategoryName('')
                          setNewCategoryHasSize(false)
                        }}
                        className="h-11 rounded-full px-3 text-xs font-semibold text-[#6B6573] hover:text-[#1E1A24] cursor-pointer"
                      >
                        Annuler
                      </button>
                    )}
                  </form>
                </section>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
