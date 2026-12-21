// Demo data: `pnpm seed`. Idempotent: everything is looked up (e-mail, title + seller) before being created.
import { randomBytes } from 'node:crypto'
import path from 'node:path'

import config from '@payload-config'
import { getPayload, type Where } from 'payload'

import { ADMIN_PERMISSIONS } from '@/access/isAdmin'
import { slugify } from '@/collections/Categories'
import { markDeliverySentAs } from '@/lib/orders/delivery'
import { placeOrderAs } from '@/lib/orders/placeOrder'
import { CATEGORIES, INITIAL_ARTICLES, INITIAL_SELLER_SUBMISSIONS } from '@/lib/prototype-data'
import type { Article, User } from '@/payload-types'

import { TEST_CATALOGUE } from './test-catalogue'

const payload = await getPayload({ config })
const HOUR = 3_600_000
const SIZED = new Set(['Robes', 'Pantalons', 'Jupes', 'Chemises', 'Hauts', 'Ensembles', 'Vestes & manteaux', 'Autres vêtements', 'Chaussures'])

const adminEmail = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase()
const adminPassword = process.env.SEED_ADMIN_PASSWORD
if (!adminEmail || !adminPassword || adminPassword.length < 12) {
  throw new Error(
    'Renseignez SEED_ADMIN_EMAIL et SEED_ADMIN_PASSWORD (12 caractères minimum) dans .env',
  )
}
// Without SEED_DEMO_PASSWORD the demo accounts get a random password nobody knows.
const demoPassword = process.env.SEED_DEMO_PASSWORD || randomBytes(24).toString('hex')

async function user(email: string, data: Partial<User>): Promise<User> {
  const { docs } = await payload.find({
    collection: 'users',
    where: { email: { equals: email } },
    limit: 1,
  })
  if (docs[0]) return docs[0]
  const password = email === adminEmail ? adminPassword! : demoPassword
  return payload.create({
    collection: 'users',
    data: { email, password, roles: ['membre'], ...data } as User,
  })
}

const admin = await user(adminEmail, {
  firstName: 'Équipe',
  lastName: 'Footoovine',
  roles: ['membre', 'admin'],
  adminPermissions: ADMIN_PERMISSIONS.map((p) => p.value),
})

const categories = new Map<string, number>()
for (const [i, name] of CATEGORIES.entries()) {
  const { docs } = await payload.find({
    collection: 'categories',
    where: { name: { equals: name } },
    limit: 1,
  })
  const category =
    docs[0] ??
    (await payload.create({
      collection: 'categories',
      data: { name, hasSize: SIZED.has(name), order: (i + 1) * 10 },
    }))
  categories.set(name, category.id)
}

const sellers = new Map<string, User>()
for (const { sellerLabel, city } of INITIAL_ARTICLES) {
  if (sellers.has(sellerLabel)) continue
  sellers.set(
    sellerLabel,
    await user(`${slugify(sellerLabel)}@demo.footoovine.local`, {
      sellerLabel,
      payoutMobileMoney: '+229 97 00 00 00',
      city,
      // Demo sellers are treated as checked, so their demo articles can be republished.
      identityStatus: 'vérifiée',
      phone: '+229 97 00 00 00',
    }),
  )
}
const buyer = await user('acheteuse-cotonou@demo.footoovine.local', {
  firstName: 'Acheteuse',
  lastName: 'Cotonou',
  city: 'Cotonou',
  phone: '+229 96 00 00 00',
})

type Listing = {
  title: string
  category: string
  priceFcfa: number
  condition: Article['condition']
  audience?: Article['audience']
  size?: string
  description: string
  image: string
}

async function article(seller: User, a: Listing, data: Partial<Article>): Promise<Article> {
  const { docs } = await payload.find({
    collection: 'articles',
    where: { and: [{ title: { equals: a.title } }, { seller: { equals: seller.id } }] },
    limit: 1,
  })
  if (docs[0]) return docs[0]
  const photo = await payload.create({
    collection: 'media',
    data: { alt: a.title, usage: 'article', owner: seller.id },
    filePath: path.join(process.cwd(), 'public', a.image),
  })
  // Trusted server code (no user): the status is set directly instead of going through the review.
  return payload.create({
    collection: 'articles',
    data: {
      title: a.title,
      category: categories.get(a.category)!,
      priceFcfa: a.priceFcfa,
      condition: a.condition,
      audience: a.audience,
      size: a.size,
      description: a.description,
      photos: [photo.id],
      seller: seller.id,
      ...data,
    } as Article,
  })
}

const now = Date.now()
const published = new Map<string, Article>()
for (const a of INITIAL_ARTICLES) {
  const doc = await article(sellers.get(a.sellerLabel)!, a, {
    detailsNote: a.detailsNote,
    status: 'Publié',
    reviewStage: 'finale',
    publishedAt: new Date(now - (10 - a.createdAtOrder) * HOUR).toISOString(),
  })
  published.set(a.title, doc)
}

// Extra listings so every category has articles while testing.
for (const [i, a] of TEST_CATALOGUE.entries()) {
  await article(sellers.get(a.sellerLabel)!, a, {
    status: 'Publié',
    reviewStage: 'finale',
    publishedAt: new Date(now - (20 + i) * HOUR).toISOString(),
  })
}

// The pending listings of the prototype's seller space belong to "Vendeuse Cotonou-01".
const cotonou01 = sellers.get('Vendeuse Cotonou-01')!
for (const s of INITIAL_SELLER_SUBMISSIONS.filter((s) => s.status !== 'Publié')) {
  await article(cotonou01, s, {
    status: s.status,
    reviewStage: 'initiale',
    adminFeedback: s.adminFeedback,
  })
}

// Two orders, as in the prototype: the dress sent 8 h ago (return pending), the shirt still to hand over.
const delivery = {
  fullName: 'Acheteuse Cotonou',
  phone: '+229 96 00 00 00',
  address: 'Akpakpa, Cotonou',
}
for (const { title, sentHoursAgo } of [
  { title: 'Chemise bleu clair', sentHoursAgo: null },
  { title: 'Jupe plissée marron', sentHoursAgo: 8 },
]) {
  const a = published.get(title)!
  if (a.sold) continue
  const res = await placeOrderAs(payload, buyer, { articleIds: [String(a.id)], delivery })
  if (!res.ok) throw new Error(res.error)
  if (sentHoursAgo !== null) {
    const seller = sellers.get(INITIAL_ARTICLES.find((x) => x.title === title)!.sellerLabel)!
    await markDeliverySentAs(
      payload,
      seller,
      Number(res.orders[0].id),
      new Date(now - sentHoursAgo * HOUR),
    )
  }
}

const count = (where: Where) =>
  payload.count({ collection: 'articles', where }).then((r) => r.totalDocs)
console.log(
  `Seed terminé : admin ${admin.email}, ${await count({ status: { equals: 'Publié' } })} articles publiés ` +
    `(${await count({ and: [{ status: { equals: 'Publié' } }, { sold: { equals: false } }] })} en vente), ` +
    `${(await payload.count({ collection: 'orders' })).totalDocs} commandes.`,
)
process.exit(0)
