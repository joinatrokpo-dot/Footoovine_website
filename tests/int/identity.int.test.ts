import { PDFDocument } from 'pdf-lib'
import type { Payload } from 'payload'
import sharp from 'sharp'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'

import { getPendingIdentitiesAs, reviewIdentityAs, submitIdentityAs } from '@/lib/identity'
import { getCatalogArticlesWith } from '@/lib/data/catalog'
import { submitFinalListingAs } from '@/lib/seller'
import type { User } from '@/payload-types'

import { createArticle } from '../helpers/articles'
import { getTestPayload, resetCollections } from '../helpers/payload'
import { makeUsers } from '../helpers/users'

let payload: Payload
afterAll(async () => payload?.destroy())

const png = async (color: string) =>
  new File([await sharp({ create: { width: 4, height: 4, channels: 3, background: color } }).png().toBuffer()], 'p.png', {
    type: 'image/png',
  })
const pdf = async () => {
  const doc = await PDFDocument.create()
  doc.addPage()
  return new File([Buffer.from(await doc.save())], 'cni.pdf', { type: 'application/pdf' })
}
const reload = (u: User) => payload.findByID({ collection: 'users', id: u.id, depth: 0 })

describe('Pièce d’identité et photos de l’annonce', () => {
  let vendeuse: User, autre: User, moderatrice: User, compta: User
  beforeEach(async () => {
    payload ??= await getTestPayload()
    await resetCollections(payload, ['media', 'users'])
    const u = await makeUsers(payload)
    vendeuse = await u.member('vendeuse@test.bj')
    autre = await u.member('autre@test.bj')
    moderatrice = await u.adminWith('modo@test.bj', ['articles'])
    compta = await u.adminWith('compta@test.bj', ['reversements', 'reclamations'])
  })

  it('la pièce peut être un fichier PDF, visible comme tel par la modération', async () => {
    expect(await submitIdentityAs(payload, vendeuse, await pdf())).toEqual({ ok: true })
    const [pending] = await getPendingIdentitiesAs(payload, moderatrice)
    expect(pending).toMatchObject({ documentIsPdf: true })
    expect(pending.documentUrl).toContain('.pdf')
    const big = new File([Buffer.alloc(4 * 1024 * 1024)], 'gros.pdf', { type: 'application/pdf' })
    expect(await submitIdentityAs(payload, autre, big)).toMatchObject({ ok: false })
    const text = new File(['bonjour'], 'cni.txt', { type: 'text/plain' })
    expect(await submitIdentityAs(payload, autre, text)).toMatchObject({ ok: false })
  })

  it('un PDF ne peut pas servir de photo d’article, même déclaré comme image', async () => {
    const data = Buffer.from(await (await pdf()).arrayBuffer())
    for (const [name, mimetype] of [['robe.pdf', 'application/pdf'], ['robe.png', 'image/png']]) {
      await expect(
        payload.create({
          collection: 'media',
          data: { alt: 'Robe', usage: 'article' },
          file: { data, name, mimetype, size: data.length },
          user: vendeuse,
          overrideAccess: false,
        }),
      ).rejects.toThrow('Seule une pièce d’identité peut être envoyée en PDF.')
    }
  })

  it('la pièce reste privée : la vendeuse et la modération seulement', async () => {
    expect(await submitIdentityAs(payload, vendeuse, await png('#111111'))).toEqual({ ok: true })
    const me = await reload(vendeuse)
    expect(me.identityStatus).toBe('à vérifier')
    const doc = me.identityDocument as number
    const canRead = (user: User | null) =>
      payload
        .find({ collection: 'media', where: { id: { equals: doc } }, user, overrideAccess: false })
        .then((r) => r.totalDocs === 1)
    expect(await canRead(vendeuse)).toBe(true)
    expect(await canRead(moderatrice)).toBe(true)
    expect(await canRead(autre)).toBe(false)
    expect(await canRead(compta)).toBe(false)
    expect(await canRead(null)).toBe(false)

    const pending = await getPendingIdentitiesAs(payload, moderatrice)
    expect(pending.map((p) => p.email)).toEqual(['vendeuse@test.bj'])
    const notes = await payload.find({ collection: 'notifications', where: { recipient: { equals: moderatrice.id } } })
    expect(notes.docs.map((n) => n.kind)).toContain('identite')
  })

  it('une nouvelle photo remplace et efface l’ancienne ; plus d’envoi une fois vérifiée', async () => {
    await submitIdentityAs(payload, vendeuse, await png('#111111'))
    const first = (await reload(vendeuse)).identityDocument as number
    await submitIdentityAs(payload, await reload(vendeuse), await png('#222222'))
    expect((await reload(vendeuse)).identityDocument).not.toBe(first)
    expect((await payload.find({ collection: 'media', where: { id: { equals: first } } })).totalDocs).toBe(0)

    await reviewIdentityAs(payload, moderatrice, vendeuse.id, 'vérifiée')
    const res = await submitIdentityAs(payload, await reload(vendeuse), await png('#333333'))
    expect(res.ok).toBe(false)
  })

  it('seule la modération décide, une seule fois, et la vendeuse est prévenue', async () => {
    await submitIdentityAs(payload, vendeuse, await png('#111111'))
    expect((await reviewIdentityAs(payload, compta, vendeuse.id, 'vérifiée')).ok).toBe(false)
    expect(await reviewIdentityAs(payload, moderatrice, vendeuse.id, 'refusée')).toEqual({ ok: true })
    expect((await reviewIdentityAs(payload, moderatrice, vendeuse.id, 'vérifiée')).ok).toBe(false)
    expect((await reload(vendeuse)).identityStatus).toBe('refusée')
    const notes = await payload.find({ collection: 'notifications', where: { recipient: { equals: vendeuse.id } } })
    expect(notes.docs.some((n) => n.kind === 'identite' && n.message.includes('refusée'))).toBe(true)
  })

  it('pas de publication sans pièce vérifiée ; photo d’annonce en premier, vraies photos gardées', async () => {
    const article = await createArticle(payload, vendeuse)
    const as = (user: User, data: object) =>
      payload.update({ collection: 'articles', id: article.id, data, user, overrideAccess: false })
    await as(moderatrice, { status: 'Accepté' })

    const form = new FormData()
    form.append('photos', await png('#00FF00'))
    form.set('listingPhoto', await png('#0000FF'))
    expect((await submitFinalListingAs(payload, vendeuse, article.id, form)).ok).toBe(true)
    const final = await payload.findByID({ collection: 'articles', id: article.id, depth: 0 })
    expect(final.photos).toHaveLength(2)
    const firstId = (p: unknown) => (typeof p === 'object' ? (p as { id: number }).id : p)
    expect(firstId(final.photos[0])).toBe(firstId(article.photos[0]))
    expect(final.listingPhoto).toBeTruthy()

    await expect(as(moderatrice, { status: 'Publié' })).rejects.toThrow(/pièce d’identité/)

    await submitIdentityAs(payload, vendeuse, await png('#111111'))
    await reviewIdentityAs(payload, moderatrice, vendeuse.id, 'vérifiée')
    expect((await as(moderatrice, { status: 'Publié' })).status).toBe('Publié')

    const [shown] = await getCatalogArticlesWith(payload, {})
    expect(shown.photos).toHaveLength(3)
    const listing = await payload.findByID({ collection: 'media', id: final.listingPhoto as number })
    expect(shown.image).toBe(listing.url)
    expect(listing.public).toBe(true)
  })
})
