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
import { useRouter } from 'next/navigation'
import { useMemo, useState } from 'react'

import type { AdminPermission } from '@/access/isAdmin'
import { useFootoovine } from '@/context/FootoovineContext'
import {
  cancelUnavailableOrder,
  markReportHandled,
  resolveClaim,
  reviewSubmission,
  updateSettings,
  upsertCategory,
} from '@/lib/actions/admin'
import type { OrderFilter, PendingSubmission } from '@/lib/data/admin'
import {
  calculateCommissionSplit,
  formatFcfa,
  type OrderRecord,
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
  orders: (OrderRecord & { number: string })[]
  claims: OpenClaim[]
  reports: SellerReport[]
  finance: AdminFinance | null
  categories: { name: string; hasSize: boolean }[]
  commissionRate: number
  deliveryFeeFcfa: number
}

type SectionKey = 'articles' | 'commandes' | 'reclamations' | 'reglages'

export function AdminSpace({
  permissions,
  submissions,
  orders,
  claims,
  reports,
  finance,
  categories,
  commissionRate: initialCommissionRate,
  deliveryFeeFcfa: initialDeliveryFeeFcfa,
}: AdminSpaceProps) {
  const router = useRouter()
  const { showToast } = useFootoovine()
  const has = (p: AdminPermission) => permissions.includes(p)

  const [section, setSection] = useState<SectionKey>('articles')
  const [orderFilter, setOrderFilter] = useState<OrderFilter>('toutes')
  const [feedbackById, setFeedbackById] = useState<Record<string, string>>({})
  const [claimNoteById, setClaimNoteById] = useState<Record<string, string>>({})
  const [commissionRate, setCommissionRate] = useState(initialCommissionRate)
  const [deliveryFeeFcfa, setDeliveryFeeFcfa] = useState(initialDeliveryFeeFcfa)
  const [newCategoryName, setNewCategoryName] = useState('')
  const [newCategoryHasSize, setNewCategoryHasSize] = useState(false)
  const [busy, setBusy] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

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

  const openReportsCount = reports.filter((r) => r.status === 'ouvert').length
  const exampleSplit = calculateCommissionSplit(5000, commissionRate)

  const runAction = async (fn: () => Promise<{ ok: boolean; error?: string }>, okToast: string) => {
    if (busy) return
    setErrorMsg(null)
    setBusy(true)
    const res = await fn()
    setBusy(false)
    if (!res.ok) {
      setErrorMsg(res.error || 'Action impossible.')
      return
    }
    showToast(okToast)
    router.refresh()
  }

  const navItems: { key: SectionKey; label: string; count?: number; visible: boolean }[] = [
    { key: 'articles', label: 'Articles à valider', count: submissions.length, visible: has('articles') },
    { key: 'commandes', label: 'Commandes', count: orders.length, visible: has('commandes') },
    {
      key: 'reclamations',
      label: 'Réclamations & alertes',
      count: claims.length + openReportsCount,
      visible: has('reclamations') || has('articles'),
    },
    {
      key: 'reglages',
      label: 'Commission & catégories',
      visible: has('reglages') || has('categories') || has('reversements'),
    },
  ]

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Conteneur principal fidèle à la Charte p. 12 : barre latérale sombre violet-900 + contenu clair */}
      <div className="overflow-hidden rounded-[32px] border border-[#E9E2F7] bg-white shadow-[0_12px_32px_-16px_rgba(46,16,101,0.16)] lg:flex">
        {/* Barre latérale sombre violet-900 */}
        <aside className="flex flex-col justify-between bg-[#2E1065] p-6 text-white lg:w-64 lg:shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[#F472B6]" />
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
                      className={`flex items-center justify-between rounded-2xl px-4 py-2.5 text-left text-xs font-bold transition cursor-pointer ${
                        active
                          ? 'bg-[#7C3AED] text-white'
                          : 'text-[#EDE9FE] hover:bg-[#4C1D95]'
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

          <div className="mt-6 border-t border-white/15 pt-4">
            <Link
              href="/cms"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#DDD6FE] hover:text-white"
            >
              <span>Secours technique (/cms)</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>
        </aside>

        {/* Contenu principal */}
        <div className="flex-1 space-y-6 bg-[#FAF9FC] p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="ftv-titre-1 text-[#2E1065]">Modération et pilotage</h1>
          </div>

          {errorMsg && (
            <div role="alert" className="rounded-2xl bg-[#FEF2F2] px-4 py-3 text-xs font-semibold text-[#B91C1C]">
              {errorMsg}
            </div>
          )}

          {/* KPIs — première carte en violet-500, les autres blanches (Charte p. 12) */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-[24px] bg-[#7C3AED] p-5 text-white shadow-[0_12px_28px_-10px_rgba(124,58,237,0.42)]">
              <p className="text-xs font-semibold text-[#EDE9FE]">À valider</p>
              <p className="mt-2 text-3xl font-extrabold tabular-nums">{submissions.length}</p>
            </div>
            <div className="rounded-[24px] border border-[#E9E2F7] bg-white p-5">
              <p className="text-xs font-semibold text-[#6B6880]">Commandes suivies</p>
              <p className="mt-2 text-3xl font-extrabold text-[#2E1065] tabular-nums">
                {orders.length}
              </p>
            </div>
            <div className="rounded-[24px] border border-[#E9E2F7] bg-white p-5">
              <p className="text-xs font-semibold text-[#6B6880]">Réclamations & alertes</p>
              <p className="mt-2 text-3xl font-extrabold text-[#2E1065] tabular-nums">
                {claims.length + openReportsCount}
              </p>
            </div>
            <div className="rounded-[24px] border border-[#E9E2F7] bg-white p-5">
              <p className="text-xs font-semibold text-[#6B6880]">Commission actuelle</p>
              <p className="mt-2 text-3xl font-extrabold text-[#7C3AED] tabular-nums">
                {initialCommissionRate} %
              </p>
            </div>
          </div>

          {/* Section Articles à valider */}
          {section === 'articles' && has('articles') && (
            <section className="rounded-[24px] border border-[#E9E2F7] bg-white p-6">
              <h2 className="ftv-titre-2 text-[#2E1065]">Articles à valider et publier</h2>
              <p className="mt-1 text-xs text-[#6B6880]">
                1re étape (initiale) : Accepter, demander un complément ou refuser. 2e étape
                (finale) : Publier au catalogue.
              </p>

              {submissions.length === 0 ? (
                <p className="mt-4 text-sm text-[#6B6880]">Aucun article en attente.</p>
              ) : (
                <div className="mt-5 space-y-4">
                  {submissions.map((sub) => (
                    <div
                      key={sub.id}
                      className="flex flex-col gap-4 rounded-2xl border border-[#E9E2F7] p-4 lg:flex-row lg:items-center lg:justify-between"
                    >
                      <div className="flex items-start gap-4">
                        <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-[10px] bg-[#F3EEFF]">
                          <Image
                            src={sub.image || '/images/articles/chemise-lin.jpg'}
                            alt={sub.title}
                            fill
                            sizes="64px"
                            className="object-cover"
                          />
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-extrabold text-[#2E1065]">{sub.title}</h3>
                            <span className="rounded-full bg-[#FFF7E6] px-2.5 py-0.5 text-[11px] font-bold text-[#B45309]">
                              Étape {sub.reviewStage}
                            </span>
                            {sub.sellerLabel && (
                              <span className="text-xs text-[#6B6880]">par {sub.sellerLabel}</span>
                            )}
                          </div>
                          <p className="mt-1 text-xs text-[#6B6880] tabular-nums">
                            {sub.category} · {sub.condition} ·{' '}
                            <strong className="text-[#7C3AED]">{formatFcfa(sub.priceFcfa)}</strong>
                          </p>
                          <p className="mt-1 text-xs text-[#6B6880]">{sub.description}</p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={feedbackById[sub.id] ?? ''}
                          onChange={(e) =>
                            setFeedbackById((prev) => ({ ...prev, [sub.id]: e.target.value }))
                          }
                          placeholder="Précision / motif…"
                          className="h-10 w-52 rounded-2xl border border-[#E9E2F7] px-3 text-xs text-[#2E1065] focus:border-[#7C3AED] focus:outline-none"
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
                          className="inline-flex h-10 items-center gap-1 rounded-full border border-[#E9E2F7] bg-white px-3.5 text-xs font-bold text-[#6D28D9] hover:border-[#7C3AED] cursor-pointer disabled:opacity-60"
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
                          className="inline-flex h-10 items-center gap-1 rounded-full bg-[#7C3AED] px-4 text-xs font-bold text-white hover:bg-[#6D28D9] cursor-pointer disabled:opacity-60"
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
                          className="inline-flex h-10 items-center gap-1 rounded-full border border-[#FBCFE8] bg-[#FDF2F8] px-3.5 text-xs font-bold text-[#BE185D] hover:border-[#BE185D] cursor-pointer disabled:opacity-60"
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
            <section className="rounded-[24px] border border-[#E9E2F7] bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Package className="h-5 w-5 text-[#7C3AED]" />
                  <h2 className="ftv-titre-2 text-[#2E1065]">Commandes</h2>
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
                      className={`rounded-full px-3.5 py-1.5 text-xs font-bold cursor-pointer ${
                        orderFilter === key
                          ? 'bg-[#2E1065] text-white'
                          : 'bg-[#F3EEFF] text-[#6D28D9]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {filteredOrders.length === 0 ? (
                <p className="mt-4 text-sm text-[#6B6880]">Aucune commande dans cette vue.</p>
              ) : (
                <div className="mt-4 space-y-3">
                  {filteredOrders.map((order) => (
                    <div
                      key={order.id}
                      className="flex flex-col gap-3 rounded-2xl border border-[#E9E2F7] p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold text-[#6D28D9] tabular-nums">
                            {order.number || `#${order.id}`}
                          </span>
                          <span className="text-sm font-extrabold text-[#2E1065]">
                            {order.articleTitle}
                          </span>
                          <span className="rounded-full bg-[#F3EEFF] px-2.5 py-0.5 text-[11px] font-bold text-[#6D28D9]">
                            {order.statusLabel}
                          </span>
                          <span className="rounded-full bg-[#FFF7E6] px-2.5 py-0.5 text-[11px] font-bold text-[#B45309]">
                            {order.payoutStatus}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#6B6880] tabular-nums">
                          {order.buyerName} ← {order.sellerLabel} · Article{' '}
                          <strong className="text-[#7C3AED]">{formatFcfa(order.priceFcfa)}</strong>{' '}
                          + livraison {formatFcfa(order.deliveryFeeFcfa)}
                        </p>
                      </div>

                      {order.statusLabel !== 'Annulée' &&
                        order.payoutStatus !== 'Reversement déclenché' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              runAction(
                                () => cancelUnavailableOrder(order.id),
                                'Commande annulée et acheteur remboursé intégralement.',
                              )
                            }
                            className="h-10 shrink-0 rounded-full border border-[#FBCFE8] bg-[#FDF2F8] px-4 text-xs font-bold text-[#BE185D] hover:border-[#BE185D] cursor-pointer disabled:opacity-60"
                          >
                            Annuler & rembourser (indisponible)
                          </button>
                        )}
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
                <section className="rounded-[24px] border border-[#E9E2F7] bg-white p-6">
                  <h2 className="ftv-titre-2 text-[#2E1065]">Réclamations & non-réceptions ouvertes</h2>
                  {claims.length === 0 ? (
                    <p className="mt-3 text-sm text-[#6B6880]">Aucune réclamation en attente.</p>
                  ) : (
                    <div className="mt-4 space-y-4">
                      {claims.map((c) => (
                        <div key={c.id} className="rounded-2xl border border-[#FBCFE8] bg-[#FDF2F8]/60 p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#6D28D9]">
                              {c.orderNumber || `Commande #${c.orderId}`}
                            </span>
                            <span className="rounded-full bg-[#FEF2F2] px-3 py-0.5 text-[11px] font-bold text-[#B91C1C]">
                              {c.type === 'non_reception' ? 'Alerte non-réception' : c.motif}
                            </span>
                          </div>
                          <p className="mt-2 text-sm text-[#2E1065]">{c.description}</p>

                          {c.photos.length > 0 && (
                            <div className="mt-3 flex flex-wrap gap-2">
                              {c.photos.map((url) => (
                                <a
                                  key={url}
                                  href={url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="relative h-16 w-16 overflow-hidden rounded-[10px] border border-[#E9E2F7]"
                                >
                                  <Image src={url} alt="Preuve réclamation" fill sizes="64px" className="object-cover" />
                                </a>
                              ))}
                            </div>
                          )}

                          <div className="mt-4 flex flex-wrap items-center gap-2">
                            <input
                              type="text"
                              value={claimNoteById[c.id] ?? ''}
                              onChange={(e) =>
                                setClaimNoteById((prev) => ({ ...prev, [c.id]: e.target.value }))
                              }
                              placeholder="Note de résolution (optionnel)…"
                              className="h-10 min-w-52 flex-1 rounded-2xl border border-[#E9E2F7] bg-white px-3 text-xs text-[#2E1065]"
                            />
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                runAction(
                                  () => resolveClaim(c.id, 'reversement', claimNoteById[c.id]),
                                  'Réclamation clôturée : reversement déclenché.',
                                )
                              }
                              className="h-10 rounded-full bg-[#7C3AED] px-4 text-xs font-bold text-white hover:bg-[#6D28D9] cursor-pointer disabled:opacity-60"
                            >
                              Reverser au vendeur
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                runAction(
                                  () => resolveClaim(c.id, 'remboursement', claimNoteById[c.id]),
                                  'Réclamation clôturée : acheteur remboursé.',
                                )
                              }
                              className="h-10 rounded-full border border-[#7C3AED] bg-white px-4 text-xs font-bold text-[#6D28D9] hover:bg-[#F3EEFF] cursor-pointer disabled:opacity-60"
                            >
                              Rembourser l’acheteur
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )}

              {has('articles') && (
                <section className="rounded-[24px] border border-[#E9E2F7] bg-white p-6">
                  <h2 className="ftv-titre-2 text-[#2E1065]">Signalements d’annonces / vendeurs</h2>
                  {reports.length === 0 ? (
                    <p className="mt-3 text-sm text-[#6B6880]">Aucun signalement reçu.</p>
                  ) : (
                    <div className="mt-4 space-y-3">
                      {reports.map((rep) => (
                        <div
                          key={rep.id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E9E2F7] p-4"
                        >
                          <div className="flex items-start gap-3">
                            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#BE185D]" />
                            <div>
                              <p className="text-sm font-bold text-[#2E1065]">
                                {rep.articleTitle} ({rep.sellerLabel})
                              </p>
                              <p className="mt-0.5 text-xs text-[#6B6880]">{rep.reason}</p>
                              {rep.details && (
                                <p className="mt-0.5 text-xs text-[#6B6880]">{rep.details}</p>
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
                              className="h-9 rounded-full border border-[#7C3AED] bg-white px-4 text-xs font-bold text-[#6D28D9] hover:bg-[#F3EEFF] cursor-pointer"
                            >
                              Marquer traité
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

          {/* Section Commission, catégories & finances */}
          {section === 'reglages' && (
            <div className="space-y-6">
              {has('reversements') && finance && (
                <section className="rounded-[24px] border border-[#E9E2F7] bg-white p-6">
                  <div className="flex items-center gap-2">
                    <Coins className="h-5 w-5 text-[#7C3AED]" />
                    <h2 className="ftv-titre-2 text-[#2E1065]">Synthèse financière</h2>
                  </div>
                  <div className="mt-4 grid gap-3 sm:grid-cols-5">
                    <div className="rounded-2xl bg-[#FAF9FC] p-3.5">
                      <p className="text-[11px] text-[#6B6880]">Ventes brutes</p>
                      <p className="mt-1 text-base font-extrabold text-[#2E1065] tabular-nums">
                        {formatFcfa(finance.salesFcfa)}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-[#F3EEFF] p-3.5">
                      <p className="text-[11px] text-[#6D28D9]">Commissions</p>
                      <p className="mt-1 text-base font-extrabold text-[#7C3AED] tabular-nums">
                        {formatFcfa(finance.commissionsFcfa)}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-[#FAF9FC] p-3.5">
                      <p className="text-[11px] text-[#6B6880]">À reverser</p>
                      <p className="mt-1 text-base font-extrabold text-[#2E1065] tabular-nums">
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
                <section className="rounded-[24px] border border-[#E9E2F7] bg-white p-6">
                  <div className="flex items-center gap-2">
                    <Percent className="h-5 w-5 text-[#7C3AED]" />
                    <h2 className="ftv-titre-2 text-[#2E1065]">
                      Commission & frais de livraison
                    </h2>
                  </div>

                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="admin-comm" className="block text-xs font-bold text-[#2E1065]">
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
                          className="h-2 flex-1 cursor-pointer accent-[#7C3AED]"
                        />
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={commissionRate}
                          onChange={(e) => setCommissionRate(Number(e.target.value) || 0)}
                          className="h-10 w-20 rounded-xl border border-[#E9E2F7] px-2 text-center text-sm font-bold text-[#2E1065] tabular-nums"
                        />
                      </div>
                      <p className="mt-2 text-xs text-[#6B6880] tabular-nums">
                        Sur 5 000 FCFA : commission{' '}
                        <strong className="text-[#7C3AED]">
                          {formatFcfa(exampleSplit.commissionFcfa)}
                        </strong>{' '}
                        · vendeur{' '}
                        <strong className="text-[#2E1065]">
                          {formatFcfa(exampleSplit.sellerShareFcfa)}
                        </strong>
                      </p>
                    </div>

                    <div>
                      <label htmlFor="admin-fee" className="block text-xs font-bold text-[#2E1065]">
                        Frais de livraison (FCFA)
                      </label>
                      <input
                        id="admin-fee"
                        type="number"
                        min={0}
                        step={100}
                        value={deliveryFeeFcfa}
                        onChange={(e) => setDeliveryFeeFcfa(Number(e.target.value) || 0)}
                        className="mt-2 h-11 w-full rounded-2xl border border-[#E9E2F7] px-3.5 text-sm font-bold text-[#2E1065] tabular-nums"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      runAction(
                        () => updateSettings({ commissionRate, deliveryFeeFcfa }),
                        'Réglages enregistrés.',
                      )
                    }
                    className="mt-5 h-11 rounded-full bg-[#7C3AED] px-6 text-xs font-bold text-white hover:bg-[#6D28D9] cursor-pointer disabled:opacity-60"
                  >
                    Enregistrer les réglages
                  </button>
                </section>
              )}

              {has('categories') && (
                <section className="rounded-[24px] border border-[#E9E2F7] bg-white p-6">
                  <div className="flex items-center gap-2">
                    <FolderPlus className="h-5 w-5 text-[#7C3AED]" />
                    <h2 className="ftv-titre-2 text-[#2E1065]">Catégories du catalogue</h2>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {categories.map((c) => (
                      <span
                        key={c.name}
                        className="rounded-full bg-[#F3EEFF] px-3.5 py-1.5 text-xs font-bold text-[#6D28D9]"
                      >
                        {c.name}
                        {c.hasSize ? ' (avec taille)' : ''}
                      </span>
                    ))}
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault()
                      if (!newCategoryName.trim()) return
                      void runAction(async () => {
                        const res = await upsertCategory({
                          name: newCategoryName.trim(),
                          hasSize: newCategoryHasSize,
                        })
                        if (res.ok) {
                          setNewCategoryName('')
                          setNewCategoryHasSize(false)
                        }
                        return res
                      }, 'Catégorie ajoutée.')
                    }}
                    className="mt-5 flex flex-wrap items-center gap-3"
                  >
                    <input
                      type="text"
                      required
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      placeholder="Nouvelle catégorie…"
                      className="h-11 min-w-52 rounded-2xl border border-[#E9E2F7] px-3.5 text-sm text-[#2E1065]"
                    />
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#2E1065]">
                      <input
                        type="checkbox"
                        checked={newCategoryHasSize}
                        onChange={(e) => setNewCategoryHasSize(e.target.checked)}
                        className="accent-[#7C3AED]"
                      />
                      <span>Taille pertinente</span>
                    </label>
                    <button
                      type="submit"
                      disabled={busy}
                      className="h-11 rounded-full border border-[#7C3AED] bg-white px-5 text-xs font-bold text-[#6D28D9] hover:bg-[#F3EEFF] cursor-pointer"
                    >
                      Ajouter
                    </button>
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
