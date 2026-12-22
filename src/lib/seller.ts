import { APIError, type Payload } from 'payload'

import { ARTICLE_AUDIENCES, type ArticleAudience } from '@/lib/prototype-data'
import { sellerSteps } from '@/lib/sellerAgreement'
import type { Article, User } from '@/payload-types'

type Result = { ok: true; id: string } | { ok: false; error: string }

const MAX_PHOTOS = 8
const MAX_PHOTO_BYTES = 10 * 1024 * 1024
const text = (form: FormData, key: string, max: number) =>
  String(form.get(key) ?? '')
    .trim()
    .slice(0, max)

// Reads the listing fields of the seller's form. Only fields present in the form are returned.
async function readListing(
  payload: Payload,
  form: FormData,
): Promise<Partial<Article> | { error: string }> {
  const data: Partial<Article> = {}
  if (form.has('title')) data.title = text(form, 'title', 120)
  if (form.has('description')) data.description = text(form, 'description', 4000)
  if (form.has('size')) data.size = text(form, 'size', 30) || null
  if (form.has('audience')) {
    const audience = text(form, 'audience', 20)
    if (audience && !ARTICLE_AUDIENCES.includes(audience as ArticleAudience))
      return { error: 'Choisissez pour qui est l’article.' }
    data.audience = (audience as ArticleAudience) || null
  }
  if (form.has('priceFcfa')) data.priceFcfa = Number(form.get('priceFcfa'))
  if (form.has('condition')) {
    const condition = form.get('condition')
    if (condition !== 'Neuf' && condition !== 'Seconde vie')
      return { error: 'Choisissez l’état de l’article.' }
    data.condition = condition
  }
  if (form.has('category')) {
    const { docs } = await payload.find({
      collection: 'categories',
      where: { name: { equals: text(form, 'category', 60) } },
      limit: 1,
      depth: 0,
    })
    if (!docs[0]) return { error: 'Choisissez une catégorie.' }
    data.category = docs[0].id
    if (docs[0].hasSize && !data.audience)
      return { error: 'Indiquez pour qui est l’article : Femme, Homme, Enfant ou Mixte.' }
  }
  if ('title' in data && !data.title) return { error: 'Indiquez le titre de l’article.' }
  return data
}

function readPhotos(form: FormData): File[] | { error: string } {
  const files = form.getAll('photos').filter((f): f is File => f instanceof File && f.size > 0)
  if (files.length > MAX_PHOTOS) return { error: `${MAX_PHOTOS} photos au maximum.` }
  if (files.some((f) => f.size > MAX_PHOTO_BYTES))
    return { error: 'Chaque photo doit faire moins de 10 Mo.' }
  return files
}

// Uploads the photos as the seller, runs `save`, and deletes the uploads again if anything fails.
async function withPhotos(
  payload: Payload,
  user: User,
  files: File[],
  alt: string,
  save: (ids: number[]) => Promise<Article>,
) {
  const ids: number[] = []
  try {
    for (const file of files) {
      const data = Buffer.from(await file.arrayBuffer())
      const media = await payload.create({
        collection: 'media',
        data: { alt: alt || 'Photo de l’article', usage: 'article' },
        file: { data, name: file.name, mimetype: file.type, size: file.size },
        user,
        overrideAccess: false,
      })
      ids.push(media.id)
    }
    return { ok: true as const, id: String((await save(ids)).id) }
  } catch (error) {
    if (ids.length) await payload.delete({ collection: 'media', where: { id: { in: ids } } })
    if (error instanceof APIError) return { ok: false as const, error: error.message }
    throw error
  }
}

// New listing: goes to the first review ('En attente de validation' / 'initiale', set by the workflow hook).
export async function submitArticleAs(
  payload: Payload,
  user: User | null,
  form: FormData,
): Promise<Result> {
  if (!user) return { ok: false, error: 'Connectez-vous pour vendre.' }
  if (!sellerSteps(user).ready) return { ok: false, error: 'Termine d’abord les étapes « Devenir vendeur ».' }
  const data = await readListing(payload, form)
  if ('error' in data) return { ok: false, error: data.error as string }
  for (const key of ['title', 'priceFcfa', 'condition', 'category'] as const) {
    if (!(key in data)) return { ok: false, error: 'Remplissez tous les champs de l’annonce.' }
  }
  const files = readPhotos(form)
  if ('error' in files) return { ok: false, error: files.error }
  if (files.length === 0) return { ok: false, error: 'Ajoutez au moins une photo.' }
  return withPhotos(payload, user, files, data.title!, (photos) =>
    payload.create({
      collection: 'articles',
      data: { ...data, photos } as Article,
      user,
      overrideAccess: false,
    }),
  )
}

// Final listing after the first acceptance (or a requested complement): the hook sends it to the final review.
// New real photos are added to the ones already checked (they stay as proof); `listingPhoto` is the optional
// nicer picture shown first in the catalogue, and a new one replaces the previous one.
export async function submitFinalListingAs(
  payload: Payload,
  user: User | null,
  id: unknown,
  form: FormData,
): Promise<Result> {
  if (!user) return { ok: false, error: 'Connectez-vous.' }
  const articleId = Number(id)
  if (!Number.isInteger(articleId) || articleId <= 0)
    return { ok: false, error: 'Article introuvable.' }
  const article = await payload.findByID({
    collection: 'articles',
    id: articleId,
    depth: 0,
    user,
    overrideAccess: false,
    disableErrors: true,
  })
  if (!article) return { ok: false, error: 'Article introuvable.' }
  const data = await readListing(payload, form)
  if ('error' in data) return { ok: false, error: data.error as string }
  const files = readPhotos(form)
  if ('error' in files) return { ok: false, error: files.error }
  const kept = (article.photos ?? []).map((p) => (typeof p === 'object' ? p.id : p))
  if (kept.length + files.length > MAX_PHOTOS)
    return { ok: false, error: `${MAX_PHOTOS} photos au maximum (${kept.length} déjà envoyées).` }
  const listing = form.get('listingPhoto')
  const listingFile = listing instanceof File && listing.size > 0 ? listing : null
  if (listingFile && listingFile.size > MAX_PHOTO_BYTES)
    return { ok: false, error: 'Chaque photo doit faire moins de 10 Mo.' }
  return withPhotos(payload, user, listingFile ? [...files, listingFile] : files, data.title ?? '', (ids) => {
    const added = listingFile ? ids.slice(0, -1) : ids
    return payload.update({
      collection: 'articles',
      id: articleId,
      data: {
        ...data,
        ...(added.length ? { photos: [...kept, ...added] } : {}),
        ...(listingFile ? { listingPhoto: ids.at(-1) } : {}),
      },
      user,
      overrideAccess: false,
      context: { finalListing: true },
    })
  })
}
