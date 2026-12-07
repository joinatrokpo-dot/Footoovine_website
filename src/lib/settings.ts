import type { Payload } from 'payload'

export async function getSettings(payload: Payload): Promise<{ commissionRate: number; deliveryFeeFcfa: number }> {
  const { commissionRate, deliveryFeeFcfa } = await payload.findGlobal({ slug: 'settings' })
  return { commissionRate: commissionRate ?? 30, deliveryFeeFcfa: deliveryFeeFcfa ?? 1000 }
}
