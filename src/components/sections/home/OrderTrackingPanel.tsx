'use client'

import { AlertTriangle, CheckCircle2, Clock, PackageCheck, ShoppingBag, Upload } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { useFootoovine } from '@/context/FootoovineContext'
import { respondToDelivery, submitClaim } from '@/lib/actions/buyerReturn'
import type { MyClaim } from '@/lib/data/buyer'
import { CLAIM_MOTIFS, formatFcfa, type OrderRecord } from '@/lib/prototype-data'

interface OrderTrackingPanelProps {
  orders: OrderRecord[]
  claims: MyClaim[]
  highlightedOrderId?: string
}

async function uploadClaimPhoto(file: File): Promise<string> {
  const form = new FormData()
  form.append('file', file)
  form.append('_payload', JSON.stringify({ alt: file.name || 'Preuve réclamation', usage: 'reclamation' }))

  const res = await fetch('/api/media', {
    method: 'POST',
    credentials: 'include',
    body: form,
  })
  const json = (await res.json().catch(() => null)) as { doc?: { id?: number | string }; errors?: { message?: string }[] } | null
  if (!res.ok || !json?.doc?.id) {
    throw new Error(json?.errors?.[0]?.message || 'Impossible d’envoyer une photo.')
  }
  return String(json.doc.id)
}

export function OrderTrackingPanel({
  orders,
  claims,
  highlightedOrderId,
}: OrderTrackingPanelProps) {
  const router = useRouter()
  const { showToast } = useFootoovine()

  const [claimOrderId, setClaimOrderId] = useState<string | null>(null)
  const [claimReason, setClaimReason] = useState<string>(CLAIM_MOTIFS[0])
  const [claimDescription, setClaimDescription] = useState('')
  const [claimFiles, setClaimFiles] = useState<File[]>([])
  const [actionError, setActionError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const handleAnswer = async (orderId: string, choice: 'ok' | 'issue' | 'not_received') => {
    if (busyId) return
    setActionError(null)
    setBusyId(orderId)
    const res = await respondToDelivery(orderId, choice)
    setBusyId(null)

    if (!res.ok) {
      setActionError(res.error)
      return
    }

    if (choice === 'issue' && 'next' in res && res.next === 'claim_form') {
      setClaimOrderId(orderId)
      setClaimReason(CLAIM_MOTIFS[0])
      setClaimDescription('')
      setClaimFiles([])
      return
    }

    showToast(
      choice === 'ok'
        ? 'Merci ! Reversement vendeur déclenché.'
        : 'Alerte de non-réception enregistrée. Reversement suspendu.',
    )
    router.refresh()
  }

  const handleClaimSubmit = async (e: React.FormEvent, orderId: string) => {
    e.preventDefault()
    if (!claimDescription.trim() || busyId) return
    setActionError(null)
    setBusyId(orderId)
    try {
      const photoIds = await Promise.all(claimFiles.map(uploadClaimPhoto))
      const res = await submitClaim({
        orderId,
        motif: claimReason,
        description: claimDescription.trim(),
        photoIds,
      })
      setBusyId(null)
      if (!res.ok) {
        setActionError(res.error)
        return
      }
      setClaimOrderId(null)
      setClaimFiles([])
      showToast('Réclamation envoyée à l’équipe Footoovine.')
      router.refresh()
    } catch (err) {
      setBusyId(null)
      setActionError(err instanceof Error ? err.message : 'Erreur lors de l’envoi de la réclamation.')
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="ftv-legende text-[#6D28D9]">Espace acheteur</p>
          <h1 className="mt-1 ftv-titre-1 text-[#2E1065]">Mes achats et livraisons</h1>
          <p className="mt-1 text-sm text-[#6B6880]">
            6 h après l’envoi du colis, tu reçois une notification pour confirmer la réception
            (rappels toutes les 4 h pendant 48 h).
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/compte/vendeur"
            className="inline-flex h-11 items-center rounded-full border border-[#7C3AED] bg-white px-5 text-xs font-bold text-[#6D28D9] transition hover:bg-[#F3EEFF]"
          >
            Passer à l’espace vendeur
          </Link>
          <Link
            href="/catalogue"
            className="inline-flex h-11 items-center gap-2 rounded-full bg-[#7C3AED] px-5 text-xs font-bold text-white shadow-[0_12px_28px_-10px_rgba(124,58,237,0.42)] hover:bg-[#6D28D9]"
          >
            <ShoppingBag className="h-4 w-4" />
            <span>Chiner</span>
          </Link>
        </div>
      </div>

      {actionError && (
        <div role="alert" className="rounded-2xl bg-[#FEF2F2] px-4 py-3 text-xs font-semibold text-[#B91C1C]">
          {actionError}
        </div>
      )}

      {/* Liste des commandes */}
      <section className="rounded-[32px] border border-[#E9E2F7] bg-white p-6 shadow-[0_12px_32px_-16px_rgba(46,16,101,0.14)] sm:p-8">
        <h2 className="ftv-titre-2 text-[#2E1065]">Mes commandes en cours & historique</h2>

        {orders.length === 0 ? (
          <div className="mt-5 rounded-[24px] border border-[#E9E2F7] bg-[#F3EEFF]/60 p-8 text-center">
            <p className="text-sm font-bold text-[#2E1065]">Tu n’as pas encore passé de commande.</p>
            <p className="mt-1 text-xs text-[#6B6880]">
              Découvre les pièces vérifiées par Footoovine et ajoute tes coups de cœur au panier.
            </p>
            <Link
              href="/catalogue"
              className="mt-4 inline-flex h-11 items-center rounded-full bg-[#7C3AED] px-6 text-xs font-bold text-white hover:bg-[#6D28D9]"
            >
              Voir le catalogue
            </Link>
          </div>
        ) : (
          <div className="mt-6 grid gap-5 lg:grid-cols-2">
            {orders.map((order) => {
              const awaitingReturn =
                order.statusLabel === 'Remise au livreur' &&
                order.deliverySentHoursAgo >= 6 &&
                !order.buyerReturnChoice
              const isHighlighted = highlightedOrderId === order.id

              return (
                <div
                  key={order.id}
                  id={`commande-${order.id}`}
                  className={`relative overflow-hidden rounded-[24px] border bg-white p-5 transition ${
                    isHighlighted
                      ? 'border-[#7C3AED] ring-2 ring-[#F3EEFF]'
                      : 'border-[#E9E2F7]'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <span className="text-xs font-bold text-[#6D28D9] tabular-nums">
                        Commande #{order.id}
                      </span>
                      <h3 className="mt-1 text-base font-extrabold text-[#2E1065]">
                        {order.articleTitle}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#6B6880]">
                        Vendeur : <strong className="text-[#2E1065]">{order.sellerLabel}</strong> ·{' '}
                        Article : <strong className="tabular-nums text-[#7C3AED]">{formatFcfa(order.priceFcfa)}</strong> +
                        livraison : <strong className="tabular-nums">{formatFcfa(order.deliveryFeeFcfa)}</strong>
                      </p>
                    </div>

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-bold ${
                        order.payoutStatus === 'Reversement déclenché'
                          ? 'bg-[#ECFDF3] text-[#15803D]'
                          : order.payoutStatus.startsWith('Suspendu')
                            ? 'bg-[#FEF2F2] text-[#B91C1C]'
                            : 'bg-[#FFF7E6] text-[#B45309]'
                      }`}
                    >
                      {order.payoutStatus}
                    </span>
                  </div>

                  <div className="mt-4 flex items-center gap-2 text-xs text-[#6B6880]">
                    <Clock className="h-4 w-4 text-[#7C3AED]" />
                    <span>Statut : {order.statusLabel}</span>
                    {order.statusLabel === 'Remise au livreur' &&
                      order.deliverySentHoursAgo < 6 &&
                      !order.buyerReturnChoice && (
                        <span>· Retour acheteur ouvert dans {6 - order.deliverySentHoursAgo} h</span>
                      )}
                  </div>

                  {awaitingReturn && (
                    <div className="mt-4 rounded-2xl border border-[#DDD6FE] bg-[#F3EEFF] p-4">
                      <p className="text-xs font-bold text-[#2E1065]">
                        As-tu bien reçu ton colis ? (délai restant estimé :{' '}
                        {Math.max(1, 54 - order.deliverySentHoursAgo)} h)
                      </p>
                      <div className="mt-3 flex flex-col gap-2">
                        <button
                          type="button"
                          disabled={busyId === order.id}
                          onClick={() => handleAnswer(order.id, 'ok')}
                          className="inline-flex items-center gap-2 rounded-full bg-[#7C3AED] px-4 py-2.5 text-left text-xs font-bold text-white hover:bg-[#6D28D9] cursor-pointer disabled:opacity-60"
                        >
                          <PackageCheck className="h-4 w-4 shrink-0" />
                          <span>Oui, j’ai reçu mon colis, tout est bon.</span>
                        </button>

                        <button
                          type="button"
                          disabled={busyId === order.id}
                          onClick={() => handleAnswer(order.id, 'issue')}
                          className="inline-flex items-center gap-2 rounded-full border border-[#DDD6FE] bg-white px-4 py-2.5 text-left text-xs font-semibold text-[#2E1065] hover:border-[#7C3AED] cursor-pointer disabled:opacity-60"
                        >
                          <AlertTriangle className="h-4 w-4 shrink-0 text-[#BE185D]" />
                          <span>Oui, j’ai reçu mon colis, mais il y a un problème.</span>
                        </button>

                        <button
                          type="button"
                          disabled={busyId === order.id}
                          onClick={() => handleAnswer(order.id, 'not_received')}
                          className="inline-flex items-center gap-2 rounded-full border border-[#E9E2F7] bg-white px-4 py-2.5 text-left text-xs font-semibold text-[#6B6880] hover:border-[#7C3AED] hover:text-[#2E1065] cursor-pointer disabled:opacity-60"
                        >
                          <AlertTriangle className="h-4 w-4 shrink-0 text-[#7C3AED]" />
                          <span>Non, je n’ai pas reçu mon colis.</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {claimOrderId === order.id && (
                    <form
                      onSubmit={(e) => handleClaimSubmit(e, order.id)}
                      className="mt-4 space-y-3 rounded-2xl border border-[#FBCFE8] bg-[#FDF2F8] p-4"
                    >
                      <p className="text-xs font-bold text-[#2E1065]">
                        Formulaire de réclamation — Commande #{order.id} ({order.articleTitle})
                      </p>

                      <div>
                        <label
                          htmlFor={`motif-${order.id}`}
                          className="block text-xs font-semibold text-[#2E1065]"
                        >
                          Motif du signalement
                        </label>
                        <select
                          id={`motif-${order.id}`}
                          value={claimReason}
                          onChange={(e) => setClaimReason(e.target.value)}
                          className="mt-1 h-10 w-full rounded-2xl border border-[#E9E2F7] bg-white px-3 text-xs text-[#2E1065] focus:border-[#7C3AED] focus:outline-none"
                        >
                          {CLAIM_MOTIFS.map((motif) => (
                            <option key={motif} value={motif}>
                              {motif}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor={`desc-${order.id}`}
                          className="block text-xs font-semibold text-[#2E1065]"
                        >
                          Description du problème
                        </label>
                        <textarea
                          id={`desc-${order.id}`}
                          rows={3}
                          required
                          value={claimDescription}
                          onChange={(e) => setClaimDescription(e.target.value)}
                          placeholder="Décris précisément le problème constaté…"
                          className="mt-1 w-full rounded-2xl border border-[#E9E2F7] bg-white p-3 text-xs text-[#2E1065] focus:border-[#7C3AED] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#E9E2F7] bg-white px-4 py-2 text-xs font-bold text-[#6D28D9] hover:border-[#7C3AED]">
                          <Upload className="h-3.5 w-3.5" />
                          <span>
                            {claimFiles.length > 0
                              ? `${claimFiles.length} photo(s) sélectionnée(s)`
                              : 'Ajouter une ou plusieurs photos'}
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            multiple
                            className="sr-only"
                            onChange={(e) => setClaimFiles(Array.from(e.target.files ?? []))}
                          />
                        </label>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="submit"
                          disabled={busyId === order.id}
                          className="h-10 rounded-full bg-[#7C3AED] px-5 text-xs font-bold text-white hover:bg-[#6D28D9] cursor-pointer disabled:opacity-60"
                        >
                          {busyId === order.id ? 'Envoi…' : 'Envoyer la réclamation'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setClaimOrderId(null)}
                          className="h-10 rounded-full px-4 text-xs font-semibold text-[#6B6880] hover:text-[#2E1065] cursor-pointer"
                        >
                          Annuler
                        </button>
                      </div>
                    </form>
                  )}

                  {order.buyerReturnChoice === 'ok' && (
                    <div className="mt-4 flex items-center gap-2 rounded-2xl bg-[#ECFDF3] px-4 py-3 text-xs font-semibold text-[#15803D]">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>Réception confirmée · Reversement vendeur déclenché.</span>
                    </div>
                  )}

                  {order.buyerReturnChoice === 'issue' && (
                    <div className="mt-4 rounded-2xl border border-[#FBCFE8] bg-[#FDF2F8] px-4 py-3 text-xs text-[#2E1065]">
                      <p className="font-bold">Réclamation enregistrée : {order.claimReason}</p>
                      {order.claimDescription && (
                        <p className="mt-1 text-[#6B6880]">{order.claimDescription}</p>
                      )}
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
        )}
      </section>

      {/* Mes réclamations */}
      <section className="rounded-[32px] border border-[#E9E2F7] bg-white p-6 sm:p-8">
        <h2 className="ftv-titre-2 text-[#2E1065]">Mes réclamations & alertes</h2>
        {claims.length === 0 ? (
          <p className="mt-2 text-sm text-[#6B6880]">Aucune réclamation ouverte.</p>
        ) : (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {claims.map((c) => (
              <div key={c.id} className="rounded-2xl border border-[#E9E2F7] bg-[#FAF9FC] p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#6D28D9]">{c.orderNumber || `#${c.orderId}`}</span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      c.status === 'ouverte'
                        ? 'bg-[#FFF7E6] text-[#B45309]'
                        : 'bg-[#ECFDF3] text-[#15803D]'
                    }`}
                  >
                    {c.status === 'ouverte'
                      ? 'En cours'
                      : c.status === 'résolue_reversement'
                        ? 'Résolue (reversement)'
                        : 'Résolue (remboursement)'}
                  </span>
                </div>
                <p className="mt-1.5 text-sm font-bold text-[#2E1065]">
                  {c.type === 'non_reception' ? 'Colis non reçu' : c.motif}
                </p>
                <p className="mt-1 text-xs text-[#6B6880]">{c.description}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
