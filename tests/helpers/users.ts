import type { Payload } from 'payload'

import { AGREEMENT_VERSION } from '@/lib/sellerAgreement'
import type { User } from '@/payload-types'

// Creates the bootstrap admin (first account) plus helpers to create members / limited admins.
export async function makeUsers(payload: Payload) {
  const create = (email: string) =>
    payload.create({ collection: 'users', data: { email, password: 'motdepasse-test-123', roles: ['membre'] } })
  const chef = await create('chef@test.bj')
  const member = (email: string) => create(email)
  // A seller who can be paid: without a Mobile Money number, payouts wait.
  const payable = async (email: string): Promise<User> =>
    payload.update({
      collection: 'users',
      id: (await create(email)).id,
      data: { payoutMobileMoney: '+229 97 00 00 00' },
    })
  const adminWith = async (email: string, adminPermissions: User['adminPermissions']): Promise<User> =>
    payload.update({
      collection: 'users',
      id: (await create(email)).id,
      data: { roles: ['membre', 'admin'], adminPermissions },
    })
  // A seller who finished the seller path (information, ID sent, commitment signed): she may propose articles.
  const seller = async (email: string): Promise<User> =>
    payload.update({
      collection: 'users',
      id: (await create(email)).id,
      data: {
        firstName: 'Awa',
        lastName: 'Dossou',
        birthDate: '1998-04-12',
        phone: '+229 97 00 00 00',
        address: 'Haie Vive, Cotonou',
        identityStatus: 'à vérifier',
        sellerAgreement: { version: AGREEMENT_VERSION, signedAt: new Date().toISOString(), signedName: 'Awa Dossou' },
      },
      overrideAccess: true,
    })
  return { chef, member, payable, adminWith, seller }
}
