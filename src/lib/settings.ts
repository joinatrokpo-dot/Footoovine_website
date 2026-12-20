import type { Payload } from 'payload'

export async function getSettings(payload: Payload): Promise<{ commissionRate: number }> {
  const { commissionRate } = await payload.findGlobal({ slug: 'settings' })
  return { commissionRate: commissionRate ?? 30 }
}
