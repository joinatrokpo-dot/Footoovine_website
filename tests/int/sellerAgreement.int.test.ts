import { PDFDocument } from 'pdf-lib'
import type { Payload } from 'payload'
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'

import * as contractPdfMod from '@/lib/contractPdf'
import { submitArticleAs } from '@/lib/seller'
import {
  AGREEMENT_VERSION,
  getSellerContractsAs,
  saveSellerProfileAs,
  sellerSteps,
  signSellerAgreementAs,
} from '@/lib/sellerAgreement'

import { getTestPayload, resetCollections } from '../helpers/payload'
import { makeUsers } from '../helpers/users'

let payload: Payload

// A 1×1 PNG, standing in for a drawn signature.
const SIGNATURE =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='

describe('Parcours vendeur et engagement signé', () => {
  beforeEach(async () => {
    payload ??= await getTestPayload()
    await resetCollections(payload, ['contracts', 'media', 'users'])
    vi.restoreAllMocks()
  })
  afterAll(async () => payload?.destroy())

  const reload = async (id: number) => payload.findByID({ collection: 'users', id, overrideAccess: true })
  const profile = { firstName: 'Awa', lastName: 'Dossou', phone: '+229 01 97 00 00 00', address: 'Haie Vive, Cotonou' }

  it('informations, pièce d’identité puis signature, avec copie par e-mail', async () => {
    const { member, adminWith } = await makeUsers(payload)
    const awa = await member('awa@test.bj')
    const mail = vi.spyOn(payload, 'sendEmail').mockResolvedValue(undefined)
    const sign = (u: typeof awa) =>
      signSellerAgreementAs(payload, u, { accepted: true, signedName: 'Awa Dossou', signature: SIGNATURE, commissionRate: 20 }, '1.2.3.4')

    // Nothing can be proposed nor signed before the information and the ID.
    expect(await submitArticleAs(payload, awa, new FormData())).toMatchObject({ ok: false })
    expect(await sign(awa)).toMatchObject({ ok: false, error: 'Complète d’abord tes informations.' })
    expect((await saveSellerProfileAs(payload, awa, { ...profile, phone: 'abc' })).ok).toBe(false)
    expect((await saveSellerProfileAs(payload, awa, profile)).ok).toBe(true)
    expect(await sign(await reload(awa.id))).toMatchObject({ ok: false, error: 'Envoie d’abord ta pièce d’identité.' })

    await payload.update({ collection: 'users', id: awa.id, data: { identityStatus: 'à vérifier' }, overrideAccess: true })
    const ready = await reload(awa.id)
    expect((await signSellerAgreementAs(payload, ready, { accepted: false, signedName: 'Awa', signature: SIGNATURE, commissionRate: 20 }, null)).ok).toBe(false)
    expect(
      await signSellerAgreementAs(payload, ready, { accepted: true, signedName: 'Awa Dossou', signature: 'data:image/png;base64,AAAA', commissionRate: 20 }, null),
    ).toMatchObject({ ok: false, error: 'Dessine ta signature dans le cadre.' })
    // A small file announcing a 30000 × 30000 image is refused before any decoding.
    const huge = Buffer.alloc(33)
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]).copy(huge)
    huge.writeUInt32BE(13, 8)
    huge.write('IHDR', 12)
    huge.writeUInt32BE(30000, 16)
    huge.writeUInt32BE(30000, 20)
    const bomb = `data:image/png;base64,${huge.toString('base64')}`
    expect(
      await signSellerAgreementAs(payload, ready, { accepted: true, signedName: 'Awa Dossou', signature: bomb, commissionRate: 20 }, null),
    ).toMatchObject({ ok: false, error: 'Dessine ta signature dans le cadre.' })
    // Two clicks at once: one signature, one PDF.
    expect(await Promise.all([sign(ready), sign(ready)])).toEqual([{ ok: true }, { ok: true }])

    const signed = await reload(awa.id)
    expect(signed.sellerAgreement).toMatchObject({ version: AGREEMENT_VERSION, signedName: 'Awa Dossou', signedIp: '1.2.3.4' })
    expect(sellerSteps(signed).ready).toBe(true)
    type Sent = { to: string; subject: string; html: string; attachments: { filename: string; content: Buffer }[] }
    const copy = mail.mock.calls.map((c) => c[0] as Sent)
    expect(copy).toHaveLength(1)
    expect(copy[0]).toMatchObject({ to: 'awa@test.bj', subject: 'Ton engagement vendeur Footoovine' })
    expect(copy[0].html).toContain('Awa Dossou')
    // The signed PDF goes with the e-mail and is kept, readable by its owner only (and the team).
    expect(copy[0].attachments[0].content.subarray(0, 5).toString()).toBe('%PDF-')
    const { docs: kept } = await payload.find({ collection: 'contracts', overrideAccess: true })
    expect(kept).toHaveLength(1)
    expect(kept[0]).toMatchObject({ version: AGREEMENT_VERSION, signedName: 'Awa Dossou', signedIp: '1.2.3.4', mimeType: 'application/pdf' })
    const other = await member('autre@test.bj')
    expect((await payload.find({ collection: 'contracts', user: other, overrideAccess: false })).docs).toHaveLength(0)
    expect((await payload.find({ collection: 'contracts', user: awa, overrideAccess: false })).docs).toHaveLength(1)

    // Signing again changes nothing and sends no second copy.
    expect(await sign(signed)).toEqual({ ok: true })
    expect(mail).toHaveBeenCalledTimes(1)

    // The « Contrats » tab: 'articles' admins only.
    const team = await adminWith('team@test.bj', ['articles'])
    const [contract] = await getSellerContractsAs(payload, team)
    expect(contract).toMatchObject({ email: 'awa@test.bj', address: 'Haie Vive, Cotonou', current: true })
    expect(contract.pdfUrl).toContain('/api/contracts/file/')
    await expect(getSellerContractsAs(payload, await adminWith('cmd@test.bj', ['commandes']))).rejects.toThrow()
    await expect(getSellerContractsAs(payload, awa)).rejects.toThrow()
  })

  it('une nouvelle version du texte : on signe à nouveau et l’ancien contrat reste', async () => {
    const { seller } = await makeUsers(payload)
    const awa = await payload.update({
      collection: 'users',
      id: (await seller('awa@test.bj')).id,
      data: { sellerAgreement: { version: 'ancienne' } },
      overrideAccess: true,
    })
    vi.spyOn(payload, 'sendEmail').mockResolvedValue(undefined)
    expect(sellerSteps(awa).ready).toBe(false)
    const old = await PDFDocument.create()
    old.addPage()
    const oldPdf = Buffer.from(await old.save())
    await payload.create({
      collection: 'contracts',
      data: { owner: awa.id, version: 'ancienne', signedAt: '2026-01-01T10:00:00Z', signedName: 'Awa Dossou' },
      file: { data: oldPdf, name: 'ancien.pdf', mimetype: 'application/pdf', size: oldPdf.length },
      overrideAccess: true,
    })
    const sign = { accepted: true, signedName: 'Awa Dossou', signature: SIGNATURE, commissionRate: 20 }
    expect(await signSellerAgreementAs(payload, awa, sign, null)).toEqual({ ok: true })
    const versions = (await payload.find({ collection: 'contracts', sort: 'signedAt', overrideAccess: true })).docs
    expect(versions.map((c) => c.version)).toEqual(['ancienne', AGREEMENT_VERSION])
  })

  it('personne ne peut écrire sa signature lui-même par l’API', async () => {
    const { member } = await makeUsers(payload)
    const awa = await member('awa@test.bj')
    await payload.update({
      collection: 'users',
      id: awa.id,
      data: { sellerAgreement: { version: AGREEMENT_VERSION, signedName: 'Faux' } },
      user: awa,
      overrideAccess: false,
    })
    expect((await reload(awa.id)).sellerAgreement?.version ?? null).toBeNull()
    await expect(
      payload.create({
        collection: 'contracts',
        data: { owner: awa.id, version: AGREEMENT_VERSION, signedAt: new Date().toISOString(), signedName: 'Faux' },
        file: { data: Buffer.from('%PDF-1.7'), name: 'faux.pdf', mimetype: 'application/pdf', size: 8 },
        user: awa,
        overrideAccess: false,
      }),
    ).rejects.toThrow()
  })

  it('une erreur de génération PDF est journalisée et renvoie un message adapté selon la cause', async () => {
    const { member } = await makeUsers(payload)
    const awa = await member('awa-err@test.bj')
    await saveSellerProfileAs(payload, awa, profile)
    await payload.update({ collection: 'users', id: awa.id, data: { identityStatus: 'à vérifier' }, overrideAccess: true })
    const ready = await reload(awa.id)
    const errLog = vi.spyOn(payload.logger, 'error').mockImplementation(() => undefined)
    vi.spyOn(payload, 'sendEmail').mockResolvedValue(undefined)

    // Missing font / asset error: clear generic error, logged.
    const pdfSpy = vi.spyOn(contractPdfMod, 'contractPdf').mockRejectedValueOnce(new Error('ENOENT: rubik-400.ttf'))
    expect(
      await signSellerAgreementAs(payload, ready, { accepted: true, signedName: 'Awa Dossou', signature: SIGNATURE, commissionRate: 20 }, null),
    ).toEqual({ ok: false, error: 'Impossible de créer le contrat pour le moment, réessaie.' })
    expect(errLog).toHaveBeenCalledTimes(1)

    // Corrupted signature PNG error: specific signature error, logged.
    pdfSpy.mockRejectedValueOnce(new contractPdfMod.SignatureImageError(new Error('bad png')))
    expect(
      await signSellerAgreementAs(payload, ready, { accepted: true, signedName: 'Awa Dossou', signature: SIGNATURE, commissionRate: 20 }, null),
    ).toEqual({ ok: false, error: 'Signature illisible : efface et signe à nouveau.' })
    expect(errLog).toHaveBeenCalledTimes(2)
  })

  it('contractPdf gère un e-mail très long sans espace', async () => {
    const pngBytes = Buffer.from(SIGNATURE.slice('data:image/png;base64,'.length), 'base64')
    const pdfBytes = await contractPdfMod.contractPdf({
      version: AGREEMENT_VERSION,
      points: ['Point court.'],
      seller: {
        name: 'Awa Dossou',
        email: `${'treslongprenom.treslongnom'.repeat(3)}@domaine-vraiment-tres-long.example.com`,
        phone: '+229 01 97 00 00 00',
        address: 'Haie Vive, Cotonou',
      },
      signedName: 'Awa Dossou',
      signedAt: new Date('2026-12-21T10:00:00Z'),
      signedIp: '1.2.3.4',
      signaturePng: new Uint8Array(pngBytes),
    })
    expect(Buffer.from(pdfBytes).subarray(0, 5).toString()).toBe('%PDF-')
    const doc = await PDFDocument.load(pdfBytes)
    expect(doc.getPageCount()).toBeGreaterThanOrEqual(1)
  })
})
