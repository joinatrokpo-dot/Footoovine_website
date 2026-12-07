// shortcut: paiement simulé, remplacer quand le prestataire béninois est choisi (fonds retenus jusqu'au retour acheteur).
type PaymentResult = { ok: true; reference: string }

const reference = (kind: string, orderId: number | string) => `SIM-${kind}-${orderId}-${Date.now().toString(36)}`

export async function holdPayment(orderId: number | string, amountFcfa: number): Promise<PaymentResult> {
  if (!Number.isInteger(amountFcfa) || amountFcfa <= 0) throw new Error('Montant invalide')
  return { ok: true, reference: reference('HOLD', orderId) }
}

export async function releaseToSeller(orderId: number | string, amountFcfa: number): Promise<PaymentResult> {
  if (!Number.isInteger(amountFcfa) || amountFcfa < 0) throw new Error('Montant invalide')
  return { ok: true, reference: reference('PAYOUT', orderId) }
}

export async function refund(orderId: number | string, amountFcfa: number): Promise<PaymentResult> {
  if (!Number.isInteger(amountFcfa) || amountFcfa < 0) throw new Error('Montant invalide')
  return { ok: true, reference: reference('REFUND', orderId) }
}
