'use client'

import { Coins } from 'lucide-react'
import { useState } from 'react'

import { markPayoutPaid } from '@/lib/actions/admin'
import type { PayoutDue } from '@/lib/data/admin'
import { formatFcfa } from '@/lib/prototype-data'

// Sellers to pay by hand: the team sends the Mobile Money transfer itself, then ticks it off here.
export function PayoutsDue({
  payouts,
  busy,
  onRunAction,
}: {
  payouts: PayoutDue[]
  busy: boolean
  onRunAction: (fn: () => Promise<{ ok: boolean; error?: string }>, okToast: string) => Promise<void>
}) {
  const [references, setReferences] = useState<Record<string, string>>({})
  const [confirmingId, setConfirmingId] = useState<string | null>(null)

  return (
    <section aria-labelledby="a-payer" className="rounded-[24px] border border-[#DCD6E3] bg-white p-6">
      <div className="flex items-center gap-2">
        <Coins aria-hidden="true" className="h-5 w-5 text-[#4B4163]" />
        <h2 id="a-payer" className="ftv-titre-2 text-[#1E1A24]">
          Vendeur(se)s à payer
        </h2>
      </div>
      <p className="mt-1 text-xs text-[#6B6573]">
        Envoie d’abord l’argent depuis ton téléphone, puis touche « Argent envoyé » pour retirer la ligne.
      </p>

      {payouts.length === 0 ? (
        <p className="mt-4 text-sm text-[#6B6573]">Personne à payer pour le moment.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {payouts.map((p) => (
            <li key={p.id} className="rounded-2xl border border-[#DCD6E3] p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-extrabold break-words text-[#1E1A24]">{p.sellerLabel}</p>
                  <p className="mt-0.5 text-base font-bold text-[#4B4163] tabular-nums">{p.mobileMoney}</p>
                  <p className="mt-0.5 text-xs text-[#6B6573]">
                    {p.orderNumber}, confirmée le {new Date(p.confirmedAt).toLocaleDateString('fr-FR', { timeZone: 'Africa/Porto-Novo' })}
                  </p>
                </div>
                <p className="text-lg font-extrabold text-[#1E1A24] tabular-nums">{formatFcfa(p.amountFcfa)}</p>
              </div>
              {p.test ? (
                <p className="mt-3 rounded-2xl bg-[#FFF7E6] px-3.5 py-2.5 text-xs font-bold text-[#B45309]">
                  Paiement test, ne rien envoyer
                </p>
              ) : (
                <>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">
                <div className="flex-1">
                  <label htmlFor={`ref-${p.id}`} className="block text-xs font-bold text-[#1E1A24]">
                    Référence du transfert (facultatif)
                  </label>
                  <input
                    id={`ref-${p.id}`}
                    type="text"
                    maxLength={100}
                    value={references[p.id] ?? ''}
                    onChange={(e) => setReferences((prev) => ({ ...prev, [p.id]: e.target.value }))}
                    className="mt-1 h-11 w-full rounded-2xl border border-[#DCD6E3] px-3.5 text-sm focus:border-[#4B4163] focus:outline-none"
                  />
                </div>
                {confirmingId !== p.id && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setConfirmingId(p.id)}
                    className="h-11 cursor-pointer rounded-full bg-[#4B4163] px-5 text-xs font-bold text-white disabled:opacity-60"
                  >
                    Argent envoyé
                  </button>
                )}
              </div>
              {confirmingId === p.id && (
                <div className="mt-3 flex flex-wrap items-center gap-2 rounded-2xl border border-[#F2C4D2] bg-[#F7E6EC] px-3 py-2">
                  <p role="status" className="text-xs font-semibold text-[#1E1A24]">
                    Tu as bien envoyé {formatFcfa(p.amountFcfa)} à {p.sellerLabel} ?
                  </p>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      await onRunAction(() => markPayoutPaid(p.id, references[p.id]), `Envoi noté : ${p.sellerLabel}.`)
                      setConfirmingId(null)
                    }}
                    className="h-11 cursor-pointer rounded-full bg-[#4B4163] px-4 text-xs font-bold text-white disabled:opacity-60"
                  >
                    Oui, c’est envoyé
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setConfirmingId(null)}
                    className="h-11 cursor-pointer rounded-full border border-[#DCD6E3] bg-white px-4 text-xs font-semibold text-[#6B6573]"
                  >
                    Annuler
                  </button>
                </div>
              )}
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
