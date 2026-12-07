'use client'

import { AlertTriangle, Bell, CheckCircle2, Clock, PackageCheck, Upload } from 'lucide-react'
import { useState } from 'react'

import { CLAIM_MOTIFS, formatFcfa, type OrderRecord } from '@/lib/prototype-data'

interface OrderTrackingPanelProps {
  orders: OrderRecord[]
  onSubmitBuyerReturn: (
    orderId: string,
    choice: 'ok' | 'issue' | 'not_received',
    claim?: { reason: string; description: string; photoAttached: boolean },
  ) => void
}

export function OrderTrackingPanel({ orders, onSubmitBuyerReturn }: OrderTrackingPanelProps) {
  const [claimOrderId, setClaimOrderId] = useState<string | null>(null)
  const [claimReason, setClaimReason] = useState<string>(CLAIM_MOTIFS[0])
  const [claimDescription, setClaimDescription] = useState('')
  const [claimPhotoName, setClaimPhotoName] = useState('')

  const handleOpenClaim = (orderId: string) => {
    setClaimOrderId(orderId)
    setClaimReason(CLAIM_MOTIFS[0])
    setClaimDescription('')
    setClaimPhotoName('')
  }

  const handleClaimSubmit = (e: React.FormEvent, orderId: string) => {
    e.preventDefault()
    if (!claimDescription.trim()) return
    onSubmitBuyerReturn(orderId, 'issue', {
      reason: claimReason,
      description: claimDescription.trim(),
      photoAttached: Boolean(claimPhotoName),
    })
    setClaimOrderId(null)
  }

  return (
    <section id="suivi-commandes" className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="rounded-[32px] border border-[#EDE9FE] bg-white p-6 shadow-[0_14px_40px_-24px_rgba(46,16,101,0.12)] sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EDE9FE] pb-5">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-[#F3EEFF] px-3.5 py-1 text-xs font-bold text-[#6D28D9]">
              <Bell className="h-3.5 w-3.5 text-[#EC4899]" />
              <span>Espace Acheteur · Suivi et retours (48 h)</span>
            </div>
            <h2 className="mt-2.5 text-2xl font-extrabold text-[#2E1065]">
              Mes commandes en cours & notifications
            </h2>
            <p className="mt-1 text-sm text-[#6B6880]">
              6 heures après l’envoi du colis par le vendeur, une notification vous invite à
              confirmer la réception (rappels toutes les 4 heures pendant 48 heures).
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-5 lg:grid-cols-2">
          {orders.map((order) => {
            const awaitingReturn =
              order.deliverySentHoursAgo >= 6 && !order.buyerReturnChoice
            return (
              <div
                key={order.id}
                className="relative overflow-hidden rounded-[24px] border border-[#EDE9FE] bg-white p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <span className="text-xs font-bold text-[#6D28D9] tabular-nums">
                      Commande {order.id}
                    </span>
                    <h3 className="mt-1 text-base font-extrabold text-[#2E1065]">
                      {order.articleTitle}
                    </h3>
                    <p className="mt-0.5 text-xs text-[#6B6880]">
                      Article : <strong className="tabular-nums">{formatFcfa(order.priceFcfa)}</strong>{' '}
                      + livraison :{' '}
                      <strong className="tabular-nums">{formatFcfa(order.deliveryFeeFcfa)}</strong>
                    </p>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      order.payoutStatus === 'Reversement déclenché'
                        ? 'bg-[#F3EEFF] text-[#6D28D9]'
                        : order.payoutStatus.startsWith('Suspendu')
                          ? 'bg-[#FDF2F8] text-[#6D28D9] ring-1 ring-[#FBCFE8]'
                          : 'bg-[#F3EEFF]/60 text-[#6B6880]'
                    }`}
                  >
                    {order.payoutStatus}
                  </span>
                </div>

                <div className="mt-4 flex items-center gap-2 text-xs text-[#6B6880]">
                  <Clock className="h-4 w-4 text-[#7C3AED]" />
                  <span>{order.statusLabel}</span>
                </div>

                {awaitingReturn && (
                  <div className="mt-4 rounded-2xl border border-[#DDD6FE] bg-[#F3EEFF]/55 p-4">
                    <p className="text-xs font-bold text-[#2E1065]">
                      Avez-vous bien reçu votre colis ? (délai restant :{' '}
                      {Math.max(1, 48 - order.deliverySentHoursAgo)} h)
                    </p>
                    <div className="mt-3 flex flex-col gap-2">
                      <button
                        type="button"
                        onClick={() => onSubmitBuyerReturn(order.id, 'ok')}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#7C3AED] px-4 py-2.5 text-left text-xs font-bold text-white hover:bg-[#6D28D9] cursor-pointer"
                      >
                        <PackageCheck className="h-4 w-4 shrink-0" />
                        <span>Oui, j’ai reçu mon colis, tout est bon.</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenClaim(order.id)}
                        className="inline-flex items-center gap-2 rounded-xl border border-[#DDD6FE] bg-white px-4 py-2.5 text-left text-xs font-semibold text-[#2E1065] hover:border-[#7C3AED] cursor-pointer"
                      >
                        <AlertTriangle className="h-4 w-4 shrink-0 text-[#EC4899]" />
                        <span>Oui, j’ai reçu mon colis, mais il y a un problème.</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onSubmitBuyerReturn(order.id, 'not_received')}
                        className="inline-flex items-center gap-2 rounded-xl border border-[#EDE9FE] bg-white px-4 py-2.5 text-left text-xs font-semibold text-[#6B6880] hover:border-[#7C3AED] hover:text-[#2E1065] cursor-pointer"
                      >
                        <AlertTriangle className="h-4 w-4 shrink-0 text-[#7C3AED]" />
                        <span>Non, je n’ai pas reçu mon colis.</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Formulaire court de réclamation prérempli */}
                {claimOrderId === order.id && (
                  <form
                    onSubmit={(e) => handleClaimSubmit(e, order.id)}
                    className="mt-4 space-y-3 rounded-2xl border border-[#FBCFE8] bg-[#FDF2F8]/55 p-4"
                  >
                    <p className="text-xs font-bold text-[#2E1065]">
                      Formulaire de réclamation — {order.id} ({order.articleTitle})
                    </p>

                    <div>
                      <label className="block text-xs font-semibold text-[#2E1065]">
                        Motif du signalement
                      </label>
                      <select
                        value={claimReason}
                        onChange={(e) => setClaimReason(e.target.value)}
                        className="mt-1 h-10 w-full rounded-xl border border-[#EDE9FE] bg-white px-3 text-xs text-[#2E1065] focus:border-[#7C3AED] focus:outline-none"
                      >
                        {CLAIM_MOTIFS.map((motif) => (
                          <option key={motif} value={motif}>
                            {motif}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#2E1065]">
                        Description du problème
                      </label>
                      <textarea
                        rows={2}
                        required
                        value={claimDescription}
                        onChange={(e) => setClaimDescription(e.target.value)}
                        placeholder="Décrivez précisément le problème constaté…"
                        className="mt-1 w-full rounded-xl border border-[#EDE9FE] bg-white p-2.5 text-xs text-[#2E1065] focus:border-[#7C3AED] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#EDE9FE] bg-white px-3 py-2 text-xs font-semibold text-[#6D28D9] hover:border-[#7C3AED]">
                        <Upload className="h-3.5 w-3.5" />
                        <span>
                          {claimPhotoName ? `Photo jointe : ${claimPhotoName}` : 'Ajouter une photo'}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          className="sr-only"
                          onChange={(e) =>
                            setClaimPhotoName(e.target.files?.[0]?.name ?? 'photo-reclamation.jpg')
                          }
                        />
                      </label>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="submit"
                        className="rounded-xl bg-[#7C3AED] px-4 py-2 text-xs font-bold text-white hover:bg-[#6D28D9] cursor-pointer"
                      >
                        Envoyer la réclamation
                      </button>
                      <button
                        type="button"
                        onClick={() => setClaimOrderId(null)}
                        className="rounded-xl px-3 py-2 text-xs font-semibold text-[#6B6880] hover:text-[#2E1065] cursor-pointer"
                      >
                        Annuler
                      </button>
                    </div>
                  </form>
                )}

                {order.buyerReturnChoice === 'ok' && (
                  <div className="mt-4 flex items-center gap-2 rounded-2xl bg-[#F3EEFF] px-4 py-3 text-xs font-semibold text-[#6D28D9]">
                    <CheckCircle2 className="h-4 w-4 text-[#7C3AED]" />
                    <span>Réception confirmée · Reversement vendeur déclenché immédiatement.</span>
                  </div>
                )}

                {order.buyerReturnChoice === 'issue' && (
                  <div className="mt-4 rounded-2xl border border-[#FBCFE8] bg-[#FDF2F8] px-4 py-3 text-xs text-[#2E1065]">
                    <p className="font-bold">Réclamation enregistrée : {order.claimReason}</p>
                    <p className="mt-1 text-[#6B6880]">{order.claimDescription}</p>
                    <p className="mt-1 font-semibold text-[#6D28D9]">
                      Reversement suspendu pendant le traitement par Footoovine.
                    </p>
                  </div>
                )}

                {order.buyerReturnChoice === 'not_received' && (
                  <div className="mt-4 rounded-2xl border border-[#FBCFE8] bg-[#FDF2F8] px-4 py-3 text-xs text-[#2E1065]">
                    <p className="font-bold">Alerte de non-réception transmise à Footoovine.</p>
                    <p className="mt-1 font-semibold text-[#6D28D9]">
                      Reversement suspendu jusqu’à résolution de la situation.
                    </p>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
