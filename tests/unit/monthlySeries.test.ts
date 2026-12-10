import { describe, expect, it } from 'vitest'

import { monthlySeries, seriesStart } from '@/lib/rules/monthlySeries'

describe('monthlySeries', () => {
  const now = new Date('2026-12-10T12:00:00Z')

  it('renvoie les 12 derniers mois, du plus ancien au plus récent, à 0 par défaut', () => {
    const s = monthlySeries([], now)
    expect(s).toHaveLength(12)
    expect(s[0]).toEqual({ month: '2026-01', value: 0 })
    expect(s[11]).toEqual({ month: '2026-12', value: 0 })
  })

  it('compte ou additionne, à l’heure du Bénin, et ignore ce qui sort de la fenêtre', () => {
    const s = monthlySeries(
      [
        { at: '2026-12-01T10:00:00Z' },
        // 30 nov. 23 h 30 UTC = 1er déc. 0 h 30 à Cotonou
        { at: '2026-11-30T23:30:00Z', value: 5000 },
        { at: '2026-11-15T10:00:00Z', value: 2000 },
        { at: '2025-12-31T22:00:00Z' }, // 31 déc. 23 h à Cotonou : hors fenêtre
      ],
      now,
    )
    expect(s[11].value).toBe(5001)
    expect(s[10]).toEqual({ month: '2026-11', value: 2000 })
    expect(s.reduce((t, p) => t + p.value, 0)).toBe(7001)
  })

  it('passe l’année et donne la borne de début en UTC', () => {
    expect(monthlySeries([], new Date('2027-02-01T00:00:00Z'), 3).map((p) => p.month)).toEqual([
      '2026-12',
      '2027-01',
      '2027-02',
    ])
    expect(seriesStart(now).toISOString()).toBe('2025-12-31T23:00:00.000Z')
  })
})
