import type { MetadataRoute } from 'next'

import { getSitemapArticlesWith } from '@/lib/data/catalog'
import { getPayloadClient } from '@/lib/payload'
import { siteUrl } from '@/lib/site'

// Built per request: the database is not reachable when the image is built.
export const dynamic = 'force-dynamic'

const PAGES = ['', '/catalogue', '/comment-ca-marche', '/notre-histoire', '/politique-de-vente', '/contact']

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = siteUrl()
  const articles = await getSitemapArticlesWith(await getPayloadClient())
  return [
    ...PAGES.map((path) => ({ url: `${site}${path}`, changeFrequency: 'daily' as const })),
    ...articles.map((a) => ({ url: `${site}/article/${a.id}`, lastModified: a.updatedAt })),
  ]
}
