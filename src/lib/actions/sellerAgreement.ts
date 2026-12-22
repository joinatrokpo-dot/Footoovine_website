'use server'

import { headers } from 'next/headers'

import { getSession } from '@/lib/payload'
import { saveSellerProfileAs, signSellerAgreementAs } from '@/lib/sellerAgreement'
import { getSettings } from '@/lib/settings'

// The seller always comes from the session cookie.
export async function saveSellerProfile(input: { firstName: string; lastName: string; birthDate: string; phone: string; address: string }) {
  const { payload, user } = await getSession()
  return saveSellerProfileAs(payload, user, input)
}

export async function signSellerAgreement(input: { accepted: boolean; signedName: string; signature: string }) {
  const { payload, user } = await getSession()
  const h = await headers()
  // Set by Vercel itself, so a visitor cannot put a made-up address in the proof.
  const ip = h.get('x-real-ip') ?? h.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null
  const { commissionRate } = await getSettings(payload)
  return signSellerAgreementAs(payload, user, { ...input, commissionRate }, ip)
}
