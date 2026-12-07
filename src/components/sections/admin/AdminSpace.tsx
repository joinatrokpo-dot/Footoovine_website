'use client'

import {
  AlertCircle,
  Check,
  MessageSquarePlus,
  Percent,
  ShieldCheck,
  X,
} from 'lucide-react'
import Image from 'next/image'
import { useState } from 'react'

import {
  calculateCommissionSplit,
  formatFcfa,
  type ArticleStatus,
  type OrderRecord,
  type SellerSubmission,
} from '@/lib/prototype-data'

interface AdminSpaceProps {
  submissions: SellerSubmission[]
  orders: OrderRecord[]
  commissionRate: number
  reports: Array<{ id: string; articleTitle: string; sellerLabel: string; reason: string }>
  onChangeCommissionRate: (rate: number) => void
  onUpdateSubmissionStatus: (
    submissionId: string,
    status: ArticleStatus,
    feedback?: string,
  ) => void
  onResolveOrderPayout: (orderId: string, action: 'release' | 'refund') => void
}

export function AdminSpace({
  submissions,
  orders,
  commissionRate,
  reports,
  onChangeCommissionRate,
  onUpdateSubmissionStatus,
  onResolveOrderPayout,
}: AdminSpaceProps) {
  const [feedbackById, setFeedbackById] = useState<Record<string, string>>({})

  const pendingCount = submissions.filter(
    (s) => s.status === 'En attente de validation' || s.status === 'Accepté',
  ).length
  const alertsCount =
    orders.filter((o) => o.payoutStatus.startsWith('Suspendu')).length + reports.length

  const exampleSplit = calculateCommissionSplit(5000, commissionRate)

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      {/* En-tête bureau Administrateur */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-[#F3EEFF] px-3.5 py-1 text-xs font-bold text-[#6D28D9]">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Administration Footoovine (vue ordinateur)</span>
          </div>
          <h1 className="mt-2.5 text-2xl font-extrabold text-[#2E1065] sm:text-3xl">
            Validation, commandes et taux de commission
          </h1>
        </div>
      </div>

      {/* KPIs + Réglage taux de commission */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="grid gap-4 sm:grid-cols-3 lg:col-span-7">
          <div className="rounded-[24px] border border-[#EDE9FE] bg-white p-5">
            <p className="text-xs font-semibold text-[#6B6880]">Articles à valider / publier</p>
            <p className="mt-2 text-3xl font-extrabold text-[#2E1065] tabular-nums">
              {pendingCount}
            </p>
            <p className="mt-1 text-xs text-[#6D28D9]">Contrôle avant mise en ligne</p>
          </div>
          <div className="rounded-[24px] border border-[#EDE9FE] bg-white p-5">
            <p className="text-xs font-semibold text-[#6B6880]">Commandes suivies</p>
            <p className="mt-2 text-3xl font-extrabold text-[#2E1065] tabular-nums">
              {orders.length}
            </p>
            <p className="mt-1 text-xs text-[#6D28D9]">Livraison coordonnée Bénin</p>
          </div>
          <div className="rounded-[24px] border border-[#FBCFE8] bg-[#FDF2F8]/60 p-5">
            <p className="text-xs font-semibold text-[#6B6880]">Réclamations & alertes</p>
            <p className="mt-2 text-3xl font-extrabold text-[#2E1065] tabular-nums">
              {alertsCount}
            </p>
            <p className="mt-1 text-xs font-semibold text-[#EC4899]">
              Reversements suspendus ou signalements
            </p>
          </div>
        </div>

        {/* Réglage du taux de commission sans toucher au code (Cahier des charges §5) */}
        <div className="rounded-[28px] border border-[#DDD6FE] bg-[#F3EEFF]/55 p-6 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Percent className="h-4 w-4 text-[#7C3AED]" />
              <h2 className="text-sm font-extrabold text-[#2E1065]">
                Réglage du taux de commission
              </h2>
            </div>
            <span className="rounded-full bg-[#7C3AED] px-3 py-1 text-xs font-bold text-white tabular-nums">
              {commissionRate} % Footoovine
            </span>
          </div>

          <div className="mt-4 flex items-center gap-4">
            <input
              type="range"
              min={5}
              max={50}
              step={1}
              value={commissionRate}
              onChange={(e) => onChangeCommissionRate(Number(e.target.value))}
              aria-label="Taux de commission Footoovine en pourcentage"
              className="h-2 flex-1 cursor-pointer accent-[#7C3AED]"
            />
            <input
              type="number"
              min={5}
              max={50}
              value={commissionRate}
              onChange={(e) =>
                onChangeCommissionRate(Math.min(50, Math.max(5, Number(e.target.value) || 30)))
              }
              className="h-10 w-20 rounded-xl border border-[#DDD6FE] bg-white px-2.5 text-center text-sm font-bold text-[#2E1065] tabular-nums focus:border-[#7C3AED] focus:outline-none"
            />
          </div>

          <p className="mt-3 text-xs text-[#6B6880] tabular-nums">
            Simulation sur 5 000 FCFA : commission{' '}
            <strong className="text-[#7C3AED]">{formatFcfa(exampleSplit.commissionFcfa)}</strong> ·
            part vendeur{' '}
            <strong className="text-[#2E1065]">{formatFcfa(exampleSplit.sellerShareFcfa)}</strong>
          </p>
        </div>
      </div>

      {/* Tableau / file de validation des articles */}
      <section className="rounded-[28px] border border-[#EDE9FE] bg-white p-6">
        <h2 className="text-lg font-extrabold text-[#2E1065]">Articles à valider et publier</h2>
        <p className="mt-1 text-xs text-[#6B6880]">
          Un vendeur ne peut jamais publier directement : l’équipe vérifie les photos puis valide.
        </p>

        <div className="mt-5 space-y-4">
          {submissions.map((sub) => (
            <div
              key={sub.id}
              className="flex flex-col gap-4 rounded-2xl border border-[#EDE9FE] p-4 lg:flex-row lg:items-center lg:justify-between"
            >
              <div className="flex items-start gap-4">
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-[#F3EEFF]">
                  <Image
                    src={sub.image}
                    alt={sub.title}
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-extrabold text-[#2E1065]">{sub.title}</h3>
                    <span className="rounded-full bg-[#F3EEFF] px-2.5 py-0.5 text-[11px] font-bold text-[#6D28D9]">
                      {sub.status}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#6B6880] tabular-nums">
                    {sub.category} · {sub.condition} · <strong>{formatFcfa(sub.priceFcfa)}</strong>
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
                  placeholder="Précision à demander (optionnel)…"
                  className="h-9 w-56 rounded-xl border border-[#EDE9FE] px-3 text-xs text-[#2E1065] focus:border-[#7C3AED] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSubmissionStatus(
                      sub.id,
                      'En attente de validation',
                      feedbackById[sub.id]?.trim() || 'Merci de renvoyer une photo nette du dos.',
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-xl border border-[#EDE9FE] bg-white px-3 py-2 text-xs font-semibold text-[#6D28D9] hover:border-[#7C3AED] cursor-pointer"
                >
                  <MessageSquarePlus className="h-3.5 w-3.5" />
                  <span>Compléments</span>
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateSubmissionStatus(sub.id, 'Publié')}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#7C3AED] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#6D28D9] cursor-pointer"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>Valider & Publier</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSubmissionStatus(
                      sub.id,
                      'Refusé',
                      feedbackById[sub.id]?.trim() || 'Article non conforme aux critères.',
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-xl border border-[#FBCFE8] bg-[#FDF2F8] px-3 py-2 text-xs font-semibold text-[#6D28D9] hover:border-[#EC4899] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5 text-[#EC4899]" />
                  <span>Refuser</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Commandes, réclamations et alertes */}
      <section className="rounded-[28px] border border-[#EDE9FE] bg-white p-6">
        <h2 className="text-lg font-extrabold text-[#2E1065]">
          Commandes, réclamations et alertes
        </h2>
        <div className="mt-4 space-y-3">
          {orders.map((order) => {
            const split = calculateCommissionSplit(order.priceFcfa, commissionRate)
            return (
              <div
                key={order.id}
                className="flex flex-col gap-3 rounded-2xl border border-[#EDE9FE] p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-[#6D28D9] tabular-nums">
                      {order.id}
                    </span>
                    <span className="text-sm font-extrabold text-[#2E1065]">
                      {order.articleTitle}
                    </span>
                    <span className="rounded-full bg-[#F3EEFF] px-2.5 py-0.5 text-[11px] font-bold text-[#6D28D9]">
                      {order.payoutStatus}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#6B6880] tabular-nums">
                    {order.buyerName} ← {order.sellerLabel} · Article {formatFcfa(order.priceFcfa)}{' '}
                    (part vendeur {formatFcfa(split.sellerShareFcfa)} · commission{' '}
                    {formatFcfa(split.commissionFcfa)})
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onResolveOrderPayout(order.id, 'release')}
                    className="rounded-xl bg-[#7C3AED] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#6D28D9] cursor-pointer"
                  >
                    Déclencher reversement
                  </button>
                  <button
                    type="button"
                    onClick={() => onResolveOrderPayout(order.id, 'refund')}
                    className="rounded-xl border border-[#EDE9FE] bg-white px-3.5 py-2 text-xs font-semibold text-[#6D28D9] hover:border-[#7C3AED] cursor-pointer"
                  >
                    Rembourser acheteur
                  </button>
                </div>
              </div>
            )
          })}

          {reports.length > 0 && (
            <div className="mt-4 space-y-2">
              {reports.map((rep) => (
                <div
                  key={rep.id}
                  className="flex items-start gap-2.5 rounded-2xl border border-[#FBCFE8] bg-[#FDF2F8] p-3.5 text-xs text-[#2E1065]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#EC4899]" />
                  <div>
                    <p className="font-bold">
                      Signalement vendeur — {rep.articleTitle} ({rep.sellerLabel})
                    </p>
                    <p className="mt-0.5 text-[#6B6880]">{rep.reason}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
