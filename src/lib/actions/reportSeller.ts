'use server'

import config from '@payload-config'
import { headers } from 'next/headers'
import { getPayload } from 'payload'

import { reportSellerAs } from '@/lib/reports'

// The reporter always comes from the session cookie.
export async function reportSeller(input: { articleId: string; reason: string; details?: string }) {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })
  return reportSellerAs(payload, user, input)
}
