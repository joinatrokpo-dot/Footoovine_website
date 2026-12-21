'use server'

import {
  markReportHandledAs,
  resolveClaimFor,
  reviewSubmissionAs,
  type ReviewDecision,
  setPepitesAs,
  updateSettingsAs,
  upsertCategoryAs,
} from '@/lib/admin'
import { cancelUnavailableOrderAs } from '@/lib/orders/cancel'
import { getSession } from '@/lib/payload'
import { markPayoutPaidAs } from '@/lib/payouts'

// Each action re-checks the admin's permission on the server (in @/lib/admin and the collections' access).

export async function reviewSubmission(id: string, decision: ReviewDecision, feedback?: string) {
  const { payload, user } = await getSession()
  return reviewSubmissionAs(payload, user, id, decision, feedback)
}

export async function resolveClaim(
  id: string,
  outcome: 'reversement' | 'remboursement',
  note?: string,
) {
  const { payload, user } = await getSession()
  return resolveClaimFor(payload, user, id, outcome, note)
}

export async function cancelUnavailableOrder(orderId: string) {
  const { payload, user } = await getSession()
  const id = Number(orderId)
  if (!Number.isInteger(id) || id <= 0)
    return { ok: false as const, error: 'Commande introuvable.' }
  return cancelUnavailableOrderAs(payload, user, id)
}

export async function markPayoutPaid(id: string, reference?: string) {
  const { payload, user } = await getSession()
  return markPayoutPaidAs(payload, user, id, reference)
}

export async function upsertCategory(input: { id?: string; name: string; hasSize: boolean }) {
  const { payload, user } = await getSession()
  return upsertCategoryAs(payload, user, input)
}

export async function updateSettings(input: { commissionRate?: number }) {
  const { payload, user } = await getSession()
  return updateSettingsAs(payload, user, input)
}

export async function markReportHandled(id: string) {
  const { payload, user } = await getSession()
  return markReportHandledAs(payload, user, id)
}

export async function setPepites(ids: string[]) {
  const { payload, user } = await getSession()
  return setPepitesAs(payload, user, ids)
}
