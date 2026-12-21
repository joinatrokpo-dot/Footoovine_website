'use client'

import {
  AlertCircle,
  ArrowRight,
  Check,
  Coins,
  FileText,
  IdCard,
  Package,
  ShieldAlert,
  X,
} from 'lucide-react'
import Image from 'next/image'
import { useEffect, useState } from 'react'

import type { AdminPermission } from '@/access/isAdmin'
import { OwnerTrendsSection, type OwnerTrends } from '@/components/sections/admin/OwnerTrends'
import { reviewIdentity } from '@/lib/actions/identity'
import type { PendingSubmission } from '@/lib/data/admin'
import type { PendingIdentity } from '@/lib/identity'
import { formatFcfa, type OrderRecord } from '@/lib/prototype-data'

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

interface AdminOverviewProps {
  permissions: AdminPermission[]
  submissions: PendingSubmission[]
  identities: PendingIdentity[]
  orders: (OrderRecord & { number: string })[]
  claims: OpenClaim[]
  reports: SellerReport[]
  finance: AdminFinance | null
  trends?: OwnerTrends | null
  busy: boolean
  onNavigate: (section: 'articles' | 'commandes' | 'reclamations' | 'reglages') => void
  onRunAction: (fn: () => Promise<{ ok: boolean; error?: string }>, okToast: string) => Promise<void>
}

export function AdminOverview({
  permissions,
  submissions,
  identities,
  orders,
  claims,
  reports,
  finance,
  trends = null,
  busy,
  onNavigate,
  onRunAction,
}: AdminOverviewProps) {
  const has = (p: AdminPermission) => permissions.includes(p)

  const [confirmRefuseId, setConfirmRefuseId] = useState<string | null>(null)
  const [enlargedIdentity, setEnlargedIdentity] = useState<PendingIdentity | null>(null)

  useEffect(() => {
    if (!enlargedIdentity) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setEnlargedIdentity(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [enlargedIdentity])

  const openReportsCount = reports.filter((r) => r.status === 'ouvert').length
  const toShipOrdersCount = orders.filter((o) => o.statusLabel === 'Payée').length
  const inDeliveryOrdersCount = orders.filter(
    (o) => o.statusLabel === 'Remise au livreur' && o.payoutStatus === 'En attente du retour',
  ).length
  const suspendedOrdersCount = orders.filter((o) => o.payoutStatus.startsWith('Suspendu')).length

  const formatSentAt = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    } catch {
      return iso
    }
  }

  return (
    <div className="space-y-6">
      {/* Tuiles KPI selon les permissions */}
      {(has('articles') || has('commandes') || has('reclamations')) && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {has('articles') && (
            <button
              type="button"
              onClick={() => onNavigate('articles')}
              className="group cursor-pointer rounded-[24px] bg-[#4B4163] p-5 text-left text-white shadow-[0_12px_28px_-10px_rgba(75,65,99,0.42)] transition hover:bg-[#3A3150]"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#EEEAF4]">Articles à valider</p>
                <ArrowRight
                  aria-hidden="true"
                  className="h-4 w-4 text-[#EEEAF4] transition group-hover:translate-x-0.5"
                />
              </div>
              <p className="mt-2 text-3xl font-extrabold tabular-nums">{submissions.length}</p>
              <p className="mt-1 text-[11px] text-[#DCD6E3]">Ouvrir l’onglet Articles</p>
            </button>
          )}

          {has('articles') && (
            <div className="rounded-[24px] border border-[#DCD6E3] bg-white p-5">
              <p className="text-xs font-semibold text-[#6B6573]">Pièces d’identité à vérifier</p>
              <p className="mt-2 text-3xl font-extrabold text-[#1E1A24] tabular-nums">
                {identities.length}
              </p>
              <p className="mt-1 text-[11px] text-[#6B6573]">Vendeuses en attente</p>
            </div>
          )}

          {has('commandes') && (
            <button
              type="button"
              onClick={() => onNavigate('commandes')}
              className="group cursor-pointer rounded-[24px] border border-[#DCD6E3] bg-white p-5 text-left transition hover:border-[#4B4163]"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#6B6573]">Commandes à suivre</p>
                <ArrowRight
                  aria-hidden="true"
                  className="h-4 w-4 text-[#4B4163] transition group-hover:translate-x-0.5"
                />
              </div>
              <p className="mt-2 text-3xl font-extrabold text-[#1E1A24] tabular-nums">
                {orders.length}
              </p>
              <p className="mt-1 text-[11px] text-[#6B6573] tabular-nums">
                {toShipOrdersCount} à remettre · {inDeliveryOrdersCount} en livraison
                {suspendedOrdersCount > 0 ? ` · ${suspendedOrdersCount} suspendue(s)` : ''}
              </p>
            </button>
          )}

          {has('reclamations') && (
            <button
              type="button"
              onClick={() => onNavigate('reclamations')}
              className="group cursor-pointer rounded-[24px] border border-[#DCD6E3] bg-white p-5 text-left transition hover:border-[#4B4163]"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#6B6573]">Réclamations ouvertes</p>
                <ArrowRight
                  aria-hidden="true"
                  className="h-4 w-4 text-[#9A4864] transition group-hover:translate-x-0.5"
                />
              </div>
              <p className="mt-2 text-3xl font-extrabold text-[#1E1A24] tabular-nums">
                {claims.length}
              </p>
              <p className="mt-1 text-[11px] text-[#6B6573]">Voir les réclamations</p>
            </button>
          )}

          {has('articles') && (
            <button
              type="button"
              onClick={() => onNavigate('reclamations')}
              className="group cursor-pointer rounded-[24px] border border-[#DCD6E3] bg-white p-5 text-left transition hover:border-[#4B4163]"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#6B6573]">Signalements ouverts</p>
                <ArrowRight
                  aria-hidden="true"
                  className="h-4 w-4 text-[#9A4864] transition group-hover:translate-x-0.5"
                />
              </div>
              <p className="mt-2 text-3xl font-extrabold text-[#1E1A24] tabular-nums">
                {openReportsCount}
              </p>
              <p className="mt-1 text-[11px] text-[#6B6573]">
                {reports.length} au total · voir l’onglet
              </p>
            </button>
          )}
        </div>
      )}

      {/* Pièces d'identité à vérifier (permission articles) */}
      {has('articles') && (
        <section
          aria-labelledby="overview-identities"
          className="rounded-[24px] border border-[#DCD6E3] bg-white p-6"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <IdCard aria-hidden="true" className="h-5 w-5 text-[#4B4163]" />
              <h2 id="overview-identities" className="ftv-titre-2 text-[#1E1A24]">
                Pièces d’identité à vérifier
              </h2>
            </div>
            <span className="rounded-full bg-[#EEEAF4] px-3 py-1 text-xs font-bold text-[#4B4163] tabular-nums">
              {identities.length}
            </span>
          </div>
          <p className="mt-1 text-xs text-[#6B6573]">
            Clique sur la photo pour l’agrandir, ou sur « PDF » pour télécharger le fichier. Les articles d’une vendeuse ne sont publiés qu’une
            fois son identité validée.
          </p>

          {identities.length === 0 ? (
            <p className="mt-4 text-sm text-[#6B6573]">
              Rien à traiter, tout est à jour.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {identities.map((item) => (
                <div
                  key={item.userId}
                  className="flex flex-col gap-4 rounded-2xl border border-[#DCD6E3] p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-3.5">
                    {item.documentUrl && item.documentIsPdf ? (
                      <a
                        href={item.documentUrl}
                        download
                        aria-label={`Télécharger le PDF de la pièce d’identité de ${item.label}`}
                        className="flex h-20 w-20 shrink-0 flex-col items-center justify-center gap-1 rounded-2xl border border-[#DCD6E3] bg-[#EEEAF4] text-xs font-semibold text-[#4B4163] transition hover:border-[#4B4163]"
                      >
                        <FileText aria-hidden="true" className="h-6 w-6" />
                        PDF
                      </a>
                    ) : item.documentUrl ? (
                      <button
                        type="button"
                        onClick={() => setEnlargedIdentity(item)}
                        aria-label={`Agrandir la pièce d’identité de ${item.label}`}
                        className="relative h-20 w-20 shrink-0 cursor-pointer overflow-hidden rounded-2xl border border-[#DCD6E3] bg-[#EEEAF4] transition hover:border-[#4B4163]"
                      >
                        <Image
                          src={item.documentUrl}
                          alt={`Pièce d’identité de ${item.label}`}
                          fill
                          unoptimized
                          sizes="80px"
                          className="object-cover"
                        />
                      </button>
                    ) : (
                      <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border border-[#DCD6E3] bg-[#EEEAF4] text-xs text-[#6B6573]">
                        Sans photo
                      </div>
                    )}

                    <div className="min-w-0">
                      <p className="text-sm font-extrabold text-[#1E1A24]">{item.label}</p>
                      <p className="truncate text-xs text-[#6B6573]">{item.email}</p>
                      <p className="mt-1 text-xs text-[#6B6573]">
                        Envoyée le {formatSentAt(item.sentAt)}
                      </p>
                    </div>
                  </div>

                  {confirmRefuseId === item.userId ? (
                    <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#F2C4D2] bg-[#F7E6EC] px-3.5 py-2.5">
                      <span className="text-xs font-semibold text-[#1E1A24]">
                        Refuser cette pièce ?
                      </span>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={async () => {
                          await onRunAction(
                            () => reviewIdentity(item.userId, 'refusée'),
                            'Pièce d’identité refusée.',
                          )
                          setConfirmRefuseId(null)
                        }}
                        className="h-11 cursor-pointer rounded-full bg-[#9A4864] px-4 text-xs font-bold text-white disabled:opacity-60"
                      >
                        Confirmer
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setConfirmRefuseId(null)}
                        className="h-11 cursor-pointer rounded-full border border-[#DCD6E3] bg-white px-4 text-xs font-semibold text-[#6B6573] hover:text-[#1E1A24]"
                      >
                        Annuler
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          onRunAction(
                            () => reviewIdentity(item.userId, 'vérifiée'),
                            'Pièce d’identité validée.',
                          )
                        }
                        className="inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-full bg-[#4B4163] px-4 text-xs font-bold text-white disabled:opacity-60"
                      >
                        <Check aria-hidden="true" className="h-3.5 w-3.5" />
                        <span>Valider</span>
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setConfirmRefuseId(item.userId)}
                        className="inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-full border border-[#F2C4D2] bg-[#F7E6EC] px-4 text-xs font-bold text-[#9A4864] hover:border-[#9A4864] disabled:opacity-60"
                      >
                        <X aria-hidden="true" className="h-3.5 w-3.5" />
                        <span>Refuser</span>
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Commandes à suivre (permission commandes) */}
      {has('commandes') && (
        <section
          aria-labelledby="overview-orders"
          className="rounded-[24px] border border-[#DCD6E3] bg-white p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Package aria-hidden="true" className="h-5 w-5 text-[#4B4163]" />
              <h2 id="overview-orders" className="ftv-titre-2 text-[#1E1A24]">
                Commandes à suivre
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('commandes')}
              className="inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-full border border-[#4B4163] px-4 text-xs font-bold text-[#4B4163] hover:bg-[#EEEAF4]"
            >
              <span>Voir toutes les commandes</span>
              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl bg-[#F4F1F6] p-4">
              <p className="text-xs font-medium text-[#6B6573]">À remettre au livreur</p>
              <p className="mt-1.5 text-2xl font-extrabold text-[#1E1A24] tabular-nums">
                {toShipOrdersCount}
              </p>
            </div>
            <div className="rounded-2xl bg-[#EEEAF4] p-4">
              <p className="text-xs font-medium text-[#4B4163]">En livraison</p>
              <p className="mt-1.5 text-2xl font-extrabold text-[#4B4163] tabular-nums">
                {inDeliveryOrdersCount}
              </p>
            </div>
            <div className="rounded-2xl bg-[#FEF2F2] p-4">
              <p className="text-xs font-medium text-[#B91C1C]">Suspendues</p>
              <p className="mt-1.5 text-2xl font-extrabold text-[#B91C1C] tabular-nums">
                {suspendedOrdersCount}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Réclamations ouvertes et signalements (permissions reclamations / articles) */}
      {(has('reclamations') || has('articles')) && (
        <section
          aria-labelledby="overview-alerts"
          className="rounded-[24px] border border-[#DCD6E3] bg-white p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ShieldAlert aria-hidden="true" className="h-5 w-5 text-[#9A4864]" />
              <h2 id="overview-alerts" className="ftv-titre-2 text-[#1E1A24]">
                Réclamations et signalements
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('reclamations')}
              className="inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-full border border-[#4B4163] px-4 text-xs font-bold text-[#4B4163] hover:bg-[#EEEAF4]"
            >
              <span>Traiter</span>
              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {has('reclamations') && (
              <div className="flex items-center justify-between rounded-2xl border border-[#F2C4D2] bg-[#F7E6EC]/60 p-4">
                <div>
                  <p className="text-xs font-semibold text-[#9A4864]">Réclamations ouvertes</p>
                  <p className="mt-1 text-2xl font-extrabold text-[#1E1A24] tabular-nums">
                    {claims.length}
                  </p>
                </div>
                <AlertCircle aria-hidden="true" className="h-6 w-6 text-[#9A4864]" />
              </div>
            )}
            {has('articles') && (
              <div className="flex items-center justify-between rounded-2xl border border-[#DCD6E3] bg-[#F4F1F6] p-4">
                <div>
                  <p className="text-xs font-semibold text-[#6B6573]">Signalements à traiter</p>
                  <p className="mt-1 text-2xl font-extrabold text-[#1E1A24] tabular-nums">
                    {openReportsCount}
                  </p>
                </div>
                <AlertCircle aria-hidden="true" className="h-6 w-6 text-[#4B4163]" />
              </div>
            )}
          </div>
        </section>
      )}

      {/* Argent (permission reversements) */}
      {has('reversements') && finance && (
        <section
          aria-labelledby="overview-finance"
          className="rounded-[24px] border border-[#DCD6E3] bg-white p-6"
        >
          <div className="flex items-center gap-2">
            <Coins aria-hidden="true" className="h-5 w-5 text-[#4B4163]" />
            <h2 id="overview-finance" className="ftv-titre-2 text-[#1E1A24]">
              Argent
            </h2>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="rounded-2xl bg-[#F4F1F6] p-4">
              <p className="text-xs font-medium text-[#6B6573]">Ventes</p>
              <p className="mt-1.5 text-xl font-extrabold text-[#1E1A24] tabular-nums">
                {formatFcfa(finance.salesFcfa)}
              </p>
            </div>
            <div className="rounded-2xl bg-[#EEEAF4] p-4">
              <p className="text-xs font-medium text-[#4B4163]">Commission</p>
              <p className="mt-1.5 text-xl font-extrabold text-[#4B4163] tabular-nums">
                {formatFcfa(finance.commissionsFcfa)}
              </p>
            </div>
            <div className="rounded-2xl bg-[#FFF7E6] p-4">
              <p className="text-xs font-medium text-[#B45309]">À reverser</p>
              <p className="mt-1.5 text-xl font-extrabold text-[#1E1A24] tabular-nums">
                {formatFcfa(finance.toPayFcfa)}
              </p>
            </div>
            <div className="rounded-2xl bg-[#ECFDF3] p-4">
              <p className="text-xs font-medium text-[#15803D]">Déjà reversé</p>
              <p className="mt-1.5 text-xl font-extrabold text-[#15803D] tabular-nums">
                {formatFcfa(finance.paidFcfa)}
              </p>
            </div>
            <div className="rounded-2xl bg-[#FEF2F2] p-4">
              <p className="text-xs font-medium text-[#B91C1C]">Remboursements</p>
              <p className="mt-1.5 text-xl font-extrabold text-[#B91C1C] tabular-nums">
                {formatFcfa(finance.refundsFcfa)}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Tendances admin principale (permission comptes) */}
      {has('comptes') && trends && <OwnerTrendsSection trends={trends} />}

      {/* Lightbox pour agrandir la pièce d'identité */}
      {enlargedIdentity && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Pièce d’identité de ${enlargedIdentity.label}`}
          onClick={() => setEnlargedIdentity(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E1A24]/70 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-2xl rounded-[28px] bg-white p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-extrabold text-[#1E1A24]">{enlargedIdentity.label}</p>
                <p className="text-xs text-[#6B6573]">
                  {enlargedIdentity.email} · envoyée le {formatSentAt(enlargedIdentity.sentAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEnlargedIdentity(null)}
                aria-label="Fermer l’aperçu"
                className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-[#EEEAF4] text-[#4B4163]"
              >
                <X aria-hidden="true" className="h-5 w-5" />
              </button>
            </div>

            <div className="relative mt-4 h-[60dvh] w-full overflow-hidden rounded-2xl bg-[#F4F1F6]">
              <Image
                src={enlargedIdentity.documentUrl}
                alt={`Pièce d’identité de ${enlargedIdentity.label}`}
                fill
                unoptimized
                sizes="(max-width: 768px) 100vw, 640px"
                className="object-contain p-2"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
