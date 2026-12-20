'use client'

import { AlertTriangle, CheckCircle2, Clock, PackageCheck, ShoppingBag, Upload, X } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useRef, useState } from 'react'

import { shrinkPhoto } from '@/components/sections/seller/photoValidation'
import { Turnstile } from '@/components/ui/Turnstile'
import { useFootoovine } from '@/context/FootoovineContext'
import { respondToDelivery, submitClaim } from '@/lib/actions/buyerReturn'
import type { MyClaim } from '@/lib/data/buyer'
import { CLAIM_MOTIFS, formatFcfa, payoutLabel, type OrderRecord } from '@/lib/prototype-data'

interface OrderTrackingPanelProps {
  orders: OrderRecord[]
  claims: MyClaim[]
  highlightedOrderId?: string
  turnstileSiteKey?: string
}

async function uploadClaimPhoto(file: File): Promise<string> {
  const form = new FormData()
  form.append('file', await shrinkPhoto(file))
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
  turnstileSiteKey,
}: OrderTrackingPanelProps) {
  const router = useRouter()
  const { showToast } = useFootoovine()

  const [claimOrderId, setClaimOrderId] = useState<string | null>(null)
  const [claimReason, setClaimReason] = useState<string>(CLAIM_MOTIFS[0])
  const [claimDescription, setClaimDescription] = useState('')
  const [claimFiles, setClaimFiles] = useState<File[]>([])
  const [actionError, setActionError] = useState<string | null>(null)
  const [claimError, setClaimError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const busyRef = useRef(false)

  const handleAnswer = async (orderId: string, choice: 'ok' | 'issue' | 'not_received') => {
    if (busyRef.current) return
    busyRef.current = true
    setActionError(null)
    setBusyId(orderId)
    try {
      const res = await respondToDelivery(orderId, choice)

      if (!res.ok) {
        setActionError(res.error)
        return
      }

      if (choice === 'issue' && 'next' in res && res.next === 'claim_form') {
        setClaimOrderId(orderId)
        setClaimReason(CLAIM_MOTIFS[0])
        setClaimDescription('')
        setClaimFiles([])
        setClaimError(null)
        return
      }

      showToast(
        choice === 'ok'
          ? 'Merci ! Ta réponse est enregistrée.'
          : 'Alerte de non-réception enregistrée. Reversement suspendu.',
      )
      router.refresh()
    } finally {
      busyRef.current = false
      setBusyId(null)
    }
  }

  const handleClaimSubmit = async (e: React.FormEvent<HTMLFormElement>, orderId: string) => {
    e.preventDefault()
    if (!claimDescription.trim() || busyRef.current) return
    busyRef.current = true
    const formData = new FormData(e.currentTarget)
    const turnstileToken = String(formData.get('cf-turnstile-response') ?? '')
    setActionError(null)
    setClaimError(null)
    setBusyId(orderId)
    try {
      const photoIds = await Promise.all(claimFiles.map(uploadClaimPhoto))
      const res = await submitClaim({
        orderId,
        motif: claimReason,
        description: claimDescription.trim(),
        photoIds,
        turnstileToken: turnstileToken || undefined,
      })
      if (!res.ok) {
        setClaimError(res.error)
        window.turnstile?.reset()
        return
      }
      setClaimOrderId(null)
      setClaimFiles([])
      showToast('Réclamation envoyée à l’équipe Footoovine.')
      router.refresh()
    } catch (err) {
      setClaimError(err instanceof Error ? err.message : 'Erreur lors de l’envoi de la réclamation.')
    } finally {
      busyRef.current = false
      setBusyId(null)
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="ftv-legende text-[#4B4163]">Espace acheteur</p>
          <h1 className="mt-1 ftv-titre-1 text-[#1E1A24]">Mes achats et livraisons</h1>
          <p className="mt-1 text-sm text-[#6B6573]">
            6 h après l’envoi du colis, tu reçois une notification pour confirmer la réception
            (rappels toutes les 4 h pendant 48 h). Passé ce délai de 48 h après la première
            notification, la vente est confirmée automatiquement.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/compte/vendeur"
            className="inline-flex h-11 items-center rounded-full border border-[#4B4163] bg-white px-5 text-xs font-bold text-[#4B4163] transition hover:bg-[#EEEAF4]"
          >
            Passer à l’espace vendeur
          </Link>
          <Link
            href="/catalogue"
            className="inline-flex h-11 items-center gap-2 rounded-full bg-[#4B4163] px-5 text-xs font-bold text-white shadow-[0_12px_28px_-10px_rgba(75,65,99,0.42)] hover:bg-[#4B4163]"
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
      <section className="rounded-[32px] border border-[#DCD6E3] bg-white p-6 shadow-[0_12px_32px_-16px_rgba(30,26,36,0.14)] sm:p-8">
        <h2 className="ftv-titre-2 text-[#1E1A24]">Mes commandes en cours & historique</h2>

        {orders.length === 0 ? (
          <div className="mt-5 rounded-[24px] border border-[#DCD6E3] bg-[#EEEAF4]/60 p-8 text-center">
            <p className="text-sm font-bold text-[#1E1A24]">Tu n’as encore rien commandé.</p>
            <p className="mt-1 text-xs text-[#6B6573]">
              Découvre les pièces vérifiées par Footoovine et ajoute tes coups de cœur au panier.
            </p>
            <Link
              href="/catalogue"
              className="mt-4 inline-flex h-11 items-center rounded-full bg-[#4B4163] px-6 text-xs font-bold text-white hover:bg-[#4B4163]"
            >
              Découvrir le catalogue
            </Link>
          </div>
        ) : (
          <div className="mt-6 grid gap-5 lg:grid-cols-2">
            {orders.map((order) => {
              const sent = order.statusLabel === 'Remise au livreur' || order.statusLabel === 'Livrée'
              const awaitingReturn =
                sent &&
                order.payoutStatus === 'En attente du retour' &&
                order.deliverySentHoursAgo >= 6 &&
                !order.buyerReturnChoice
              const isHighlighted = highlightedOrderId === order.id

              return (
                <div
                  key={order.id}
                  id={`commande-${order.id}`}
                  className={`relative overflow-hidden rounded-[24px] border bg-white p-5 transition ${
                    isHighlighted
                      ? 'border-[#4B4163] ring-2 ring-[#EEEAF4]'
                      : 'border-[#DCD6E3]'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <span className="text-xs font-bold text-[#4B4163] tabular-nums">
                        Commande #{order.id}
                      </span>
                      <h3 className="mt-1 text-base font-extrabold text-[#1E1A24]">
                        {order.articleTitle}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#6B6573]">
                        Vendeur : <strong className="text-[#1E1A24]">{order.sellerLabel}</strong> ·{' '}
                        Article : <strong className="tabular-nums text-[#4B4163]">{formatFcfa(order.priceFcfa)}</strong>
                        {order.deliveryFeeFcfa > 0
                          ? ` + livraison : ${formatFcfa(order.deliveryFeeFcfa)}`
                          : ' · livraison à payer au livreur'}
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
                      {payoutLabel(order.payoutStatus)}
                    </span>
                  </div>

                  <div className="mt-4 flex items-center gap-2 text-xs text-[#6B6573]">
                    <Clock className="h-4 w-4 text-[#4B4163]" />
                    <span>Statut : {order.statusLabel}</span>
                    {order.statusLabel === 'Remise au livreur' &&
                      order.deliverySentHoursAgo < 6 &&
                      !order.buyerReturnChoice && (
                        <span>· Retour acheteur ouvert dans {6 - order.deliverySentHoursAgo} h</span>
                      )}
                  </div>

                  {awaitingReturn && (
                    <div className="mt-4 rounded-2xl border border-[#DCD6E3] bg-[#EEEAF4] p-4">
                      <p className="text-xs font-bold text-[#1E1A24]">
                        As-tu bien reçu ton colis ? (délai restant estimé :{' '}
                        {Math.max(1, 54 - order.deliverySentHoursAgo)} h)
                      </p>
                      <p className="mt-1 text-[11px] text-[#4B4163]">
                        Sans réponse sous 48 h après la première notification, la vente est
                        confirmée automatiquement.
                      </p>
                      <div className="mt-3 flex flex-col gap-2">
                        <button
                          type="button"
                          disabled={busyId === order.id}
                          onClick={() => handleAnswer(order.id, 'ok')}
                          className="inline-flex items-center gap-2 rounded-full bg-[#4B4163] px-4 py-2.5 text-left text-xs font-bold text-white hover:bg-[#4B4163] cursor-pointer disabled:opacity-60"
                        >
                          <PackageCheck className="h-4 w-4 shrink-0" />
                          <span>Oui, j’ai reçu mon colis, tout est bon.</span>
                        </button>

                        <button
                          type="button"
                          disabled={busyId === order.id}
                          onClick={() => handleAnswer(order.id, 'issue')}
                          className="inline-flex items-center gap-2 rounded-full border border-[#DCD6E3] bg-white px-4 py-2.5 text-left text-xs font-semibold text-[#1E1A24] hover:border-[#4B4163] cursor-pointer disabled:opacity-60"
                        >
                          <AlertTriangle className="h-4 w-4 shrink-0 text-[#9A4864]" />
                          <span>Oui, j’ai reçu mon colis, mais il y a un problème.</span>
                        </button>

                        <button
                          type="button"
                          disabled={busyId === order.id}
                          onClick={() => handleAnswer(order.id, 'not_received')}
                          className="inline-flex items-center gap-2 rounded-full border border-[#DCD6E3] bg-white px-4 py-2.5 text-left text-xs font-semibold text-[#6B6573] hover:border-[#4B4163] hover:text-[#1E1A24] cursor-pointer disabled:opacity-60"
                        >
                          <AlertTriangle className="h-4 w-4 shrink-0 text-[#4B4163]" />
                          <span>Non, je n’ai pas reçu mon colis.</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {claimOrderId === order.id && (
                    <form
                      onSubmit={(e) => handleClaimSubmit(e, order.id)}
                      className="mt-4 space-y-3 rounded-2xl border border-[#F2C4D2] bg-[#F7E6EC] p-4"
                    >
                      <p className="text-xs font-bold text-[#1E1A24]">
                        Formulaire de réclamation — Commande #{order.id} ({order.articleTitle})
                      </p>

                      <div>
                        <label
                          htmlFor={`motif-${order.id}`}
                          className="block text-xs font-semibold text-[#1E1A24]"
                        >
                          Motif du signalement
                        </label>
                        <select
                          id={`motif-${order.id}`}
                          value={claimReason}
                          onChange={(e) => setClaimReason(e.target.value)}
                          className="mt-1 h-11 w-full rounded-2xl border border-[#DCD6E3] bg-white px-3 text-xs text-[#1E1A24] focus:border-[#4B4163] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4B4163]/40"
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
                          className="block text-xs font-semibold text-[#1E1A24]"
                        >
                          Description du problème
                        </label>
                        <textarea
                          id={`desc-${order.id}`}
                          rows={3}
                          required
                          value={claimDescription}
                          onChange={(e) => setClaimDescription(e.target.value)}
                          aria-invalid={Boolean(claimError)}
                          aria-describedby={claimError ? `claim-error-${order.id}` : undefined}
                          placeholder="Décris précisément le problème constaté…"
                          className="mt-1 w-full rounded-2xl border border-[#DCD6E3] bg-white p-3 text-xs text-[#1E1A24] focus:border-[#4B4163] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4B4163]/40"
                        />
                      </div>

                      <div>
                        <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-[#DCD6E3] bg-white px-4 py-2 text-xs font-bold text-[#4B4163] hover:border-[#4B4163]">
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
                            onChange={(e) => {
                              const selected = Array.from(e.target.files ?? [])
                              if (selected.length > 0) setClaimFiles(selected)
                              e.target.value = ''
                            }}
                          />
                        </label>
                        {claimFiles.length > 0 && (
                          <ul className="mt-2 flex flex-wrap gap-1.5">
                            {claimFiles.map((file, idx) => (
                              <li
                                key={`${file.name}-${idx}`}
                                className="inline-flex items-center gap-1.5 rounded-full border border-[#DCD6E3] bg-white px-2.5 py-1 text-[11px] text-[#1E1A24]"
                              >
                                <span className="max-w-36 truncate">{file.name}</span>
                                <button
                                  type="button"
                                  aria-label={`Retirer ${file.name}`}
                                  onClick={() =>
                                    setClaimFiles((prev) => prev.filter((_, i) => i !== idx))
                                  }
                                  className="text-[#6B6573] hover:text-[#9A4864] cursor-pointer"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      <Turnstile siteKey={turnstileSiteKey} />

                      {claimError && (
                        <p
                          id={`claim-error-${order.id}`}
                          role="alert"
                          className="rounded-2xl bg-[#FEF2F2] px-3 py-2 text-xs font-semibold text-[#B91C1C]"
                        >
                          {claimError}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="submit"
                          disabled={busyId === order.id}
                          className="h-11 rounded-full bg-[#4B4163] px-5 text-xs font-bold text-white hover:bg-[#4B4163] cursor-pointer disabled:opacity-60"
                        >
                          {busyId === order.id ? 'Envoi…' : 'Envoyer la réclamation'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setClaimOrderId(null)}
                          className="h-11 rounded-full px-4 text-xs font-semibold text-[#6B6573] hover:text-[#1E1A24] cursor-pointer"
                        >
                          Annuler
                        </button>
                      </div>
                    </form>
                  )}

                  {order.buyerReturnChoice === 'ok' && (
                    <div className="mt-4 flex items-center gap-2 rounded-2xl bg-[#ECFDF3] px-4 py-3 text-xs font-semibold text-[#15803D]">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>Réception confirmée, merci !</span>
                    </div>
                  )}

                  {order.buyerReturnChoice === 'issue' && (
                    <div className="mt-4 rounded-2xl border border-[#F2C4D2] bg-[#F7E6EC] px-4 py-3 text-xs text-[#1E1A24]">
                      <p className="font-bold">Réclamation enregistrée : {order.claimReason}</p>
                      {order.claimDescription && (
                        <p className="mt-1 text-[#6B6573]">{order.claimDescription}</p>
                      )}
                      <p className="mt-1 font-semibold text-[#4B4163]">
                        Reversement suspendu pendant le traitement par Footoovine.
                      </p>
                    </div>
                  )}

                  {order.buyerReturnChoice === 'not_received' && (
                    <div className="mt-4 rounded-2xl border border-[#F2C4D2] bg-[#F7E6EC] px-4 py-3 text-xs text-[#1E1A24]">
                      <p className="font-bold">Alerte de non-réception transmise à Footoovine.</p>
                      <p className="mt-1 font-semibold text-[#4B4163]">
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
      <section className="rounded-[32px] border border-[#DCD6E3] bg-white p-6 sm:p-8">
        <h2 className="ftv-titre-2 text-[#1E1A24]">Mes réclamations & alertes</h2>
        {claims.length === 0 ? (
          <p className="mt-2 text-sm text-[#6B6573]">Aucune réclamation ouverte.</p>
        ) : (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {claims.map((c) => (
              <div key={c.id} className="rounded-2xl border border-[#DCD6E3] bg-[#F4F1F6] p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#4B4163]">{c.orderNumber || `#${c.orderId}`}</span>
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
                <p className="mt-1.5 text-sm font-bold text-[#1E1A24]">
                  {c.type === 'non_reception' ? 'Colis non reçu' : c.motif}
                </p>
                <p className="mt-1 text-xs text-[#6B6573]">{c.description}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
