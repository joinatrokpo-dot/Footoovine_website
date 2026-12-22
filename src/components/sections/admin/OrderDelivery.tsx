import type { AdminOrder } from '@/lib/data/admin'

const day = (iso: string) =>
  new Date(iso).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Porto-Novo' })

function buyerStep(order: AdminOrder) {
  if (order.buyerReturnChoice === 'ok') return 'Réception confirmée par le/la client(e)'
  if (order.buyerReturnChoice === 'issue') return 'Reçu, avec une réclamation'
  if (order.buyerReturnChoice === 'not_received') return 'Colis signalé non reçu'
  if (order.payoutStatus === 'Reversement déclenché') return 'Vente confirmée sans réponse du/de la client(e)'
  return order.deliverySentAt ? 'Réponse du/de la client(e) attendue' : null
}

// Where a parcel is and whom to call about it, for the team.
export function OrderDelivery({ order }: { order: AdminOrder }) {
  const answer = buyerStep(order)
  const cancelled = order.statusLabel === 'Annulée'
  return (
    <div className="mt-2 space-y-2 text-xs text-[#6B6573]">
      <ol aria-label="Suivi de la livraison" className="space-y-0.5">
        <li>Payée le {day(order.createdAt)}</li>
        {order.deliverySentAt ? (
          <li>Remise au livreur le {day(order.deliverySentAt)}</li>
        ) : (
          !cancelled && <li className="font-semibold text-[#B45309]">Pas encore remise au livreur</li>
        )}
        {cancelled ? <li className="font-semibold text-[#B91C1C]">Commande annulée</li> : answer && <li>{answer}</li>}
      </ol>
      <div className="break-words text-[#1E1A24]">
        <p>
          Livrer à {order.buyerName}, {order.deliveryAddress}
          {order.deliveryNotes && ` (${order.deliveryNotes})`}
        </p>
        <a
          href={`tel:${order.buyerPhone.replace(/[^\d+]/g, '')}`}
          className="inline-flex min-h-11 items-center font-bold text-[#4B4163] underline"
        >
          {order.buyerPhone}
        </a>
      </div>
    </div>
  )
}
