import config from '@payload-config'
import { getPayload, type Payload } from 'payload'

export async function getTestPayload(): Promise<Payload> {
  if (!process.env.DATABASE_URL?.includes('footoovine_test')) {
    throw new Error('Les tests doivent tourner sur la base footoovine_test')
  }
  return getPayload({ config })
}

export async function resetCollections(payload: Payload, slugs: Parameters<Payload['delete']>[0]['collection'][]) {
  for (const collection of slugs) {
    await payload.delete({ collection, where: { id: { exists: true } }, overrideAccess: true })
  }
}
