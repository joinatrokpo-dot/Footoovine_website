import type { CollectionAfterChangeHook, CollectionAfterDeleteHook, PayloadRequest } from 'payload'

import type { Article } from '@/payload-types'

// The real photos plus the optional listing photo.
const photoIds = (a: Pick<Article, 'photos' | 'listingPhoto'> | undefined) =>
  [...(a?.photos ?? []), ...(a?.listingPhoto ? [a.listingPhoto] : [])].map((p) => (typeof p === 'object' ? p.id : p))

// A photo is public only while an article holding it is published (Media read access relies on it).
async function syncPhotos(req: PayloadRequest, ids: number[]) {
  if (ids.length === 0) return
  const published = await req.payload.find({
    collection: 'articles',
    where: {
      and: [{ or: [{ photos: { in: ids } }, { listingPhoto: { in: ids } }] }, { status: { equals: 'Publié' } }],
    },
    depth: 0,
    pagination: false,
    overrideAccess: true,
    req,
  })
  const visible = new Set(published.docs.flatMap((a) => photoIds(a)))
  const shown = ids.filter((id) => visible.has(id))
  const hidden = ids.filter((id) => !visible.has(id))
  for (const [group, isPublic] of [[shown, true], [hidden, false]] as const) {
    if (group.length === 0) continue
    await req.payload.update({
      collection: 'media',
      where: { id: { in: group } },
      data: { public: isPublic },
      overrideAccess: true,
      req,
    })
  }
}

export const syncPhotoVisibility: CollectionAfterChangeHook<Article> = async ({ doc, previousDoc, operation, req }) => {
  const before = operation === 'update' ? photoIds(previousDoc) : []
  const after = photoIds(doc)
  const changed =
    operation === 'create' ||
    doc.status !== previousDoc?.status ||
    before.length !== after.length ||
    before.some((id, i) => id !== after[i])
  if (changed) await syncPhotos(req, [...new Set([...before, ...after])])
  return doc
}

export const hidePhotosOfDeletedArticle: CollectionAfterDeleteHook<Article> = async ({ doc, req }) => {
  await syncPhotos(req, photoIds(doc))
  return doc
}
