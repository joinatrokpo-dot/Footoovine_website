import type { Payload } from 'payload'
import sharp from 'sharp'

import type { Article, User } from '@/payload-types'

// Creates an article as `seller` through the access-checked API, with one real photo.
export async function createArticle(payload: Payload, seller: User, data: Partial<Article> = {}): Promise<Article> {
  const png = await sharp({ create: { width: 4, height: 4, channels: 3, background: '#7C3AED' } }).png().toBuffer()
  const photo = await payload.create({
    collection: 'media',
    data: { alt: 'Photo', usage: 'article' },
    file: { data: png, name: 'photo.png', mimetype: 'image/png', size: png.length },
    user: seller,
    overrideAccess: false,
  })
  const categoryId =
    data.category ??
    (await payload.find({ collection: 'categories', where: { name: { equals: 'Autres vêtements' } } })).docs[0].id
  return payload.create({
    collection: 'articles',
    data: {
      title: 'Chemise en lin',
      category: categoryId,
      priceFcfa: 5000,
      condition: 'Seconde vie',
      size: 'M',
      description: 'Chemise propre.',
      photos: [photo.id],
      ...data,
    } as Article,
    user: seller,
    overrideAccess: false,
  })
}

// Moves an article straight to 'Publié' through the real two-step review.
export async function publishArticle(payload: Payload, article: Article, seller: User, admin: User) {
  const as = (user: User, data: Partial<Article>) =>
    payload.update({ collection: 'articles', id: article.id, data, user, overrideAccess: false })
  await as(admin, { status: 'Accepté' })
  await as(seller, { description: 'Annonce finale.' })
  // Publication needs the seller's identity checked.
  await payload.update({ collection: 'users', id: seller.id, data: { identityStatus: 'vérifiée' } })
  return as(admin, { status: 'Publié' })
}
