'use server'

import { getSession } from '@/lib/payload'
import { submitArticleAs, submitFinalListingAs } from '@/lib/seller'

// Form fields: title, category (name), priceFcfa, condition, size, description, photos (files).
export async function submitArticle(formData: FormData) {
  const { payload, user } = await getSession()
  return submitArticleAs(payload, user, formData)
}

export async function submitFinalListing(id: string, formData: FormData) {
  const { payload, user } = await getSession()
  return submitFinalListingAs(payload, user, id, formData)
}
