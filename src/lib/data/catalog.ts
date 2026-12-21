import type { Payload, Where } from 'payload'

import { getPayloadClient } from '@/lib/payload'
import type { ArticleAudience, ArticleCondition, CatalogArticle } from '@/lib/prototype-data'
import type { Article, Category, Media, User } from '@/payload-types'

export type CatalogFilters = {
  query?: string
  category?: string
  condition?: 'Tout' | ArticleCondition
  audience?: 'Tout' | ArticleAudience
  size?: string
  minPrice?: number
  maxPrice?: number
  sort?: 'prix_asc' | 'prix_desc' | 'recents'
}

const SORTS = { prix_asc: 'priceFcfa', prix_desc: '-priceFcfa', recents: '-publishedAt' } as const
const PUBLIC: Where[] = [{ status: { equals: 'Publié' } }, { sold: { equals: false } }]

export const photoUrls = (photos: unknown[] | null | undefined) =>
  (photos ?? []).flatMap((p) => (p && typeof p === 'object' && (p as Media).url ? [(p as Media).url!] : []))
export const photoUrl = (photos: unknown[] | null | undefined) => photoUrls(photos)[0] ?? ''
const categoryName = (c: Article['category']) => (typeof c === 'object' ? (c as Category).name : '')

// Only public fields of the seller leave the server (label and city, never e-mail or phone).
export function toCatalogArticle(a: Article): CatalogArticle {
  const seller = typeof a.seller === 'object' ? (a.seller as User) : null
  return {
    id: String(a.id),
    title: a.title,
    category: categoryName(a.category),
    priceFcfa: a.priceFcfa,
    condition: a.condition,
    audience: a.audience ?? undefined,
    size: a.size ?? undefined,
    description: a.description ?? '',
    detailsNote: a.detailsNote ?? '',
    // The optional listing photo first, then the real photos the team checked.
    image: photoUrl([a.listingPhoto, ...a.photos]),
    photos: photoUrls([a.listingPhoto, ...a.photos]),
    sellerLabel: seller?.sellerLabel ?? '',
    city: seller?.city ?? '',
    createdAtOrder: a.publishedAt ? new Date(a.publishedAt).getTime() : 0,
  }
}

const str = (v: unknown, max = 100) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null)

export async function getCatalogArticlesWith(
  payload: Payload,
  filters: CatalogFilters = {},
): Promise<CatalogArticle[]> {
  const and: Where[] = [...PUBLIC]
  const query = str(filters.query)
  if (query) and.push({ or: [{ title: { like: query } }, { description: { like: query } }] })
  const rawCategory = str(filters.category)
  // Keep old links to « Vêtements » working after the split into « Autres vêtements ».
  const category =
    rawCategory.toLowerCase() === 'vêtements' || rawCategory.toLowerCase() === 'vetements'
      ? 'Autres vêtements'
      : rawCategory
  if (category && category !== 'Toutes') and.push({ 'category.name': { equals: category } })
  if (filters.condition === 'Neuf' || filters.condition === 'Seconde vie') {
    and.push({ condition: { equals: filters.condition } })
  }
  // Mixte articles belong to both Femme and Homme.
  if (filters.audience === 'Femme' || filters.audience === 'Homme') {
    and.push({ audience: { in: [filters.audience, 'Mixte'] } })
  } else if (filters.audience === 'Enfant' || filters.audience === 'Mixte') {
    and.push({ audience: { equals: filters.audience } })
  }
  const size = str(filters.size, 30)
  if (size) and.push({ size: { equals: size } })
  const min = num(filters.minPrice)
  if (min !== null) and.push({ priceFcfa: { greater_than_equal: min } })
  const max = num(filters.maxPrice)
  if (max !== null) and.push({ priceFcfa: { less_than_equal: max } })

  const { docs } = await payload.find({
    collection: 'articles',
    where: { and },
    sort: SORTS[filters.sort ?? 'recents'] ?? SORTS.recents,
    depth: 1,
    limit: 200,
  })
  return docs.map(toCatalogArticle)
}

// null when the article does not exist, is not published or is already sold.
export async function getArticleWith(
  payload: Payload,
  id: unknown,
): Promise<CatalogArticle | null> {
  const n = Number(id)
  if (!Number.isInteger(n) || n <= 0) return null
  const { docs } = await payload.find({
    collection: 'articles',
    where: { and: [{ id: { equals: n } }, ...PUBLIC] },
    depth: 1,
    limit: 1,
  })
  return docs[0] ? toCatalogArticle(docs[0]) : null
}

// The team's « Pépites du mois », in the chosen order; a sold or unpublished one simply drops out.
export async function getPepitesWith(payload: Payload): Promise<CatalogArticle[]> {
  const { pepites } = await payload.findGlobal({ slug: 'settings', depth: 0 })
  const ids = (pepites ?? []).map((p) => (typeof p === 'object' ? p.id : p))
  if (!ids.length) return []
  const { docs } = await payload.find({
    collection: 'articles',
    where: { and: [{ id: { in: ids } }, ...PUBLIC] },
    depth: 1,
    limit: ids.length,
  })
  return ids.flatMap((id) => docs.filter((d) => d.id === id)).map(toCatalogArticle)
}

export async function getCategoriesWith(
  payload: Payload,
): Promise<{ id: string; name: string; hasSize: boolean }[]> {
  const { docs } = await payload.find({
    collection: 'categories',
    sort: 'order',
    limit: 0,
    depth: 0,
  })
  return docs.map((c) => ({ id: String(c.id), name: c.name, hasSize: Boolean(c.hasSize) }))
}

export const getCatalogArticles = async (filters?: CatalogFilters) =>
  getCatalogArticlesWith(await getPayloadClient(), filters)
export const getArticle = async (id: string) => getArticleWith(await getPayloadClient(), id)
export const getCategories = async () => getCategoriesWith(await getPayloadClient())

// Every published, unsold article for the sitemap: ids and dates only, no 200 cap.
export async function getSitemapArticlesWith(payload: Payload): Promise<{ id: string; updatedAt: string }[]> {
  const res = await payload.find({
    collection: 'articles',
    where: { and: PUBLIC },
    select: { updatedAt: true },
    depth: 0,
    pagination: false,
    overrideAccess: false,
  })
  return res.docs.map((a) => ({ id: String(a.id), updatedAt: a.updatedAt }))
}
