import { describe, expect, it } from 'vitest'

import { calculateCommissionSplit } from '@/lib/rules/commission'
import { decidePayout } from '@/lib/rules/payoutDecision'
import { returnTimeline } from '@/lib/rules/returnTimeline'

describe('commission', () => {
  it('exemples du cahier des charges', () => {
    expect(calculateCommissionSplit(5000, 30)).toEqual({ commissionFcfa: 1500, sellerShareFcfa: 3500, sellerRatePercent: 70 })
    expect(calculateCommissionSplit(500, 30)).toEqual({ commissionFcfa: 150, sellerShareFcfa: 350, sellerRatePercent: 70 })
  })
  it('arrondi : la somme fait toujours le prix', () => {
    expect(calculateCommissionSplit(4999, 30)).toMatchObject({ commissionFcfa: 1500, sellerShareFcfa: 3499 })
  })
  it('taux nul : tout pour le vendeur', () => {
    expect(calculateCommissionSplit(5000, 0)).toMatchObject({ commissionFcfa: 0, sellerShareFcfa: 5000 })
  })
})

describe('échéances du retour acheteur', () => {
  const at = (s: string) => new Date(`2026-12-07T${s}:00Z`)
  const day = (d: number, s: string) => new Date(`2026-12-${String(d).padStart(2, '0')}T${s}:00Z`)
  const sent = at('10:00')

  it('1re notification 6 h après « Livraison envoyée », pas encore de délai', () => {
    const t = returnTimeline(null, sent, at('11:00'))
    expect(t.firstNoticeDueAt).toEqual(at('16:00'))
    expect(t.deadlineAt).toBeNull()
    expect(t.nextReminderAt).toBeNull()
    expect(t.deadlinePassed).toBe(false)
  })

  it('rappels toutes les 4 h après la 1re notification', () => {
    const first = at('16:00')
    expect(returnTimeline(first, sent, at('16:05')).nextReminderAt).toEqual(at('20:00'))
    expect(returnTimeline(first, sent, at('20:01'), at('20:01')).nextReminderAt).toEqual(day(8, '00:00'))
  })

  it('tâche en retard de 12 h : un seul rappel dû, le suivant après le dernier envoyé', () => {
    const first = at('16:00')
    const late = day(8, '04:30')
    expect(returnTimeline(first, sent, late).nextReminderAt).toEqual(at('20:00'))
    expect(returnTimeline(first, sent, late, late).nextReminderAt).toEqual(day(8, '08:00'))
  })

  it('délai de 48 h compté depuis la 1re notification', () => {
    const first = at('16:00')
    expect(returnTimeline(first, sent, day(9, '15:59')).deadlineAt).toEqual(day(9, '16:00'))
    expect(returnTimeline(first, sent, day(9, '15:59')).deadlinePassed).toBe(false)
    const after = returnTimeline(first, sent, day(9, '16:01'), day(9, '12:00'))
    expect(after.deadlinePassed).toBe(true)
    expect(after.nextReminderAt).toBeNull()
  })
})

describe('décision de reversement', () => {
  const base = { openClaims: 0, openAlerts: 0, deadlinePassed: false, payoutDone: false }
  it.each([
    [{ ...base, buyerReturnChoice: 'ok' as const }, 'release'],
    [{ ...base, buyerReturnChoice: 'issue' as const }, 'hold'],
    [{ ...base, buyerReturnChoice: 'not_received' as const }, 'hold'],
    [{ ...base, deadlinePassed: true }, 'release'],
    [{ ...base, deadlinePassed: true, openClaims: 1 }, 'hold'],
    [{ ...base, deadlinePassed: true, openAlerts: 1 }, 'hold'],
    [base, 'wait'],
    [{ ...base, buyerReturnChoice: 'ok' as const, payoutDone: true }, 'wait'],
  ])('%o → %s', (input, expected) => {
    expect(decidePayout(input)).toBe(expected)
  })
})
