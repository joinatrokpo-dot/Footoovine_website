import config from '@payload-config'
import { getPayload, type Payload } from 'payload'

export async function getTestPayload(): Promise<Payload> {
  if (!process.env.DATABASE_URL?.includes('footoovine_test')) {
    throw new Error('Les tests doivent tourner sur la base footoovine_test')
  }
  const payload = await getPayload({ config })
  // The amounts in the tests are computed at 30 %, whatever the rate the migrations left in the shared test base.
  await payload.updateGlobal({ slug: 'settings', data: { commissionRate: 30 } })
  return payload
}

type Slug = Parameters<Payload['delete']>[0]['collection']

// Collections that point to users/media are always emptied first, so the deletes never hit a foreign key.
const DEPENDENTS: Slug[] = ['favorites', 'notifications', 'seller-reports', 'payouts', 'claims', 'orders', 'articles']

export async function resetCollections(payload: Payload, slugs: Slug[]) {
  for (const collection of new Set([...DEPENDENTS, ...slugs])) {
    await payload.delete({ collection, where: { id: { exists: true } }, overrideAccess: true })
  }
}
