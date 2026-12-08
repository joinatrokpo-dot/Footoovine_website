import type { MetadataRoute } from 'next'

import { siteUrl } from '@/lib/site'

// Read at request time: the image is built without the production environment.
export const dynamic = 'force-dynamic'

export default function robots(): MetadataRoute.Robots {
  if (process.env.ROBOTS_ALLOW_INDEXING !== 'true') return { rules: { userAgent: '*', disallow: '/' } }
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/cms', '/api', '/admin', '/compte', '/panier', '/acheter', '/connexion', '/inscription', '/mot-de-passe'],
    },
    sitemap: `${siteUrl()}/sitemap.xml`,
  }
}
