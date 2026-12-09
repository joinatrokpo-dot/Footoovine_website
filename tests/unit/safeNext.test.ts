import { describe, expect, it } from 'vitest'

import { safeNext } from '@/lib/safeNext'

describe('safeNext', () => {
  it('keeps same-site paths', () => {
    expect(safeNext('/compte/vendeur?x=1#a')).toBe('/compte/vendeur?x=1#a')
  })
  it.each([
    '//evil.com',
    '/\\evil.com',
    '/\t/evil.com',
    '/.//evil.com',
    '/a/..//evil.com',
    'https://evil.com',
    'evil',
    '',
    undefined,
  ])('rejects %j', (next) => {
    expect(safeNext(next, '/compte/acheteur')).toBe('/compte/acheteur')
  })
})
