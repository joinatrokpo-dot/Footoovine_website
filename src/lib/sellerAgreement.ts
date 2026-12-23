import { sql } from '@payloadcms/db-postgres'
import type { Payload } from 'payload'

import { userHasPermission } from '@/access/isAdmin'
import { PHONE } from '@/lib/account'
import { contractPdf, SignatureImageError } from '@/lib/contractPdf'
import { escape, sendMailAfterResponse } from '@/lib/email/send'
import { withTransaction } from '@/lib/transaction'
import type { User } from '@/payload-types'
import { isAdultBirthDate, isBirthDateOfAdult } from '@/lib/birthDate'

type Result = { ok: true } | { ok: false; error: string }

// Change the version whenever the rules change: every seller then signs the new one before selling again.
export const AGREEMENT_VERSION = '2026-12-22b'
// Earlier versions whose rules are unchanged (wording only): their signature still counts.
const SAME_RULES_VERSIONS = ['2026-12-22']
export const isCurrentAgreement = (version?: string | null) =>
  version === AGREEMENT_VERSION || SAME_RULES_VERSIONS.includes(version ?? '')

// Parts between ** are highlighted (badges in the PDF, bold on the site).
// shortcut: first draft written from the sales policy, to be reviewed by the owner (and a lawyer later).
export function agreementText(commissionRate: number): { title: string; points: string[] } {
  return {
    title: 'Engagement vendeur Footoovine',
    points: [
      'Je vends uniquement des articles qui m’appartiennent, authentiques et en bon état, décrits honnêtement.',
      'Mes photos montrent l’article réel, défauts compris. Footoovine garde les photos validées comme preuve.',
      'La photo d’identité envoyée est bien la mienne et mes informations (nom, numéro, adresse) sont exactes.',
      'Dès qu’une commande est payée, je remets le colis au livreur rapidement et je clique sur « Livraison envoyée ».',
      `J’accepte la commission de Footoovine : **${commissionRate} % du prix de l’article**. Je reçois ma part sur mon numéro Mobile Money une fois la vente confirmée par le/la client(e), ou **48 h après la livraison** sans réclamation.`,
      'En cas de réclamation justifiée (article non conforme ou non reçu), le/la client(e) est remboursé(e) et je ne reçois pas de reversement.',
      'Footoovine peut refuser ou retirer un article, et suspendre mon compte, si je ne respecte pas cet engagement ou la politique de vente.',
      'Cet engagement s’applique à toutes mes ventes sur Footoovine, tant que j’y vends.',
    ],
  }
}

type SellerFields = Pick<User, 'firstName' | 'lastName' | 'birthDate' | 'phone' | 'address' | 'identityStatus' | 'sellerAgreement'>

// The three steps of the seller path, all needed before proposing an article.
export function sellerSteps(user: SellerFields) {
  const profile = Boolean(user.firstName?.trim() && user.lastName?.trim() && isBirthDateOfAdult(user.birthDate) && user.phone?.trim() && user.address?.trim())
  const identity = user.identityStatus === 'à vérifier' || user.identityStatus === 'vérifiée'
  const agreement = isCurrentAgreement(user.sellerAgreement?.version)
  return { profile, identity, agreement, ready: profile && identity && agreement }
}

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')


export async function saveSellerProfileAs(
  payload: Payload,
  user: User | null,
  input: { firstName?: unknown; lastName?: unknown; birthDate?: unknown; phone?: unknown; address?: unknown },
): Promise<Result> {
  if (!user) return { ok: false, error: 'Connecte-toi.' }
  const data = {
    firstName: text(input.firstName, 80),
    lastName: text(input.lastName, 80),
    birthDate: text(input.birthDate, 10),
    phone: text(input.phone, 20),
    address: text(input.address, 200),
  }
  if (!data.firstName || !data.lastName) return { ok: false, error: 'Indique ton prénom et ton nom.' }
  // The 100-year cap only catches typing mistakes in a new date; a saved one stays valid.
  const birthDateOk = data.birthDate === user.birthDate ? isBirthDateOfAdult(data.birthDate) : isAdultBirthDate(data.birthDate)
  if (!birthDateOk) return { ok: false, error: 'Indique ta date de naissance (tu dois avoir au moins 18 ans).' }
  if (!PHONE.test(data.phone)) return { ok: false, error: 'Indique un numéro de téléphone valide.' }
  if (data.address.length < 5) return { ok: false, error: 'Indique ton adresse (quartier, rue, repère).' }
  await payload.update({ collection: 'users', id: user.id, data, overrideAccess: true })
  return { ok: true }
}

// A drawn signature arrives as a PNG data URL from the signature pad.
const PNG_DATA_URL = 'data:image/png;base64,'
const MAX_SIGNATURE_BYTES = 300 * 1024
const MAX_SIGNATURE_SIDE = 3000

function signaturePng(value: unknown): Uint8Array | null {
  if (typeof value !== 'string' || !value.startsWith(PNG_DATA_URL)) return null
  const bytes = Buffer.from(value.slice(PNG_DATA_URL.length), 'base64')
  const isPng = bytes.length > 24 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  if (!isPng || bytes.length > MAX_SIGNATURE_BYTES) return null
  // Width and height from the IHDR header: a tiny file announcing a huge image would exhaust memory once decoded.
  const width = bytes.readUInt32BE(16)
  const height = bytes.readUInt32BE(20)
  return width > 0 && height > 0 && width <= MAX_SIGNATURE_SIDE && height <= MAX_SIGNATURE_SIDE ? new Uint8Array(bytes) : null
}

export async function signSellerAgreementAs(
  payload: Payload,
  user: User | null,
  input: { accepted?: unknown; signedName?: unknown; signature?: unknown; commissionRate: number },
  ip: string | null,
): Promise<Result> {
  if (!user) return { ok: false, error: 'Connecte-toi.' }
  const steps = sellerSteps(user)
  if (!steps.profile) return { ok: false, error: 'Complète d’abord tes informations.' }
  if (!steps.identity) return { ok: false, error: 'Envoie d’abord ta photo d’identité.' }
  if (steps.agreement) return { ok: true }
  const signedName = text(input.signedName, 160)
  if (input.accepted !== true) return { ok: false, error: 'Coche la case pour accepter l’engagement.' }
  if (signedName.length < 3) return { ok: false, error: 'Tape ton nom complet pour signer.' }
  const png = signaturePng(input.signature)
  if (!png) return { ok: false, error: 'Dessine ta signature dans le cadre.' }

  const signedAt = new Date()
  const { title, points } = agreementText(input.commissionRate)
  let pdf: Uint8Array
  try {
    pdf = await contractPdf({
      version: AGREEMENT_VERSION,
      points,
      seller: {
        name: [user.firstName, user.lastName].filter(Boolean).join(' '),
        email: user.email,
        phone: user.phone ?? '',
        address: user.address ?? '',
      },
      signedName,
      signedAt,
      signedIp: ip,
      signaturePng: png,
    })
  } catch (err) {
    payload.logger.error({ err }, 'Impossible de créer le contrat vendeur PDF')
    if (err instanceof SignatureImageError) {
      return { ok: false, error: 'Signature illisible : efface et signe à nouveau.' }
    }
    return { ok: false, error: 'Impossible de créer le contrat pour le moment, réessaie.' }
  }
  const filename = `engagement-vendeur-${user.id}-${signedAt.getTime()}.pdf`
  const signedNow = await withTransaction(payload, async (req, db) => {
    // Row lock on the seller: a double click cannot sign (and keep a PDF) twice.
    await db.execute(sql`SELECT id FROM users WHERE id = ${user.id} FOR UPDATE`)
    const me = await payload.findByID({ collection: 'users', id: user.id, depth: 0, overrideAccess: true, req })
    if (isCurrentAgreement(me.sellerAgreement?.version)) return false
    // Kept for good, one document per signature: a new version never overwrites what was signed before.
    // shortcut: the PDF is uploaded inside the transaction; if it rolls back, an orphan PDF stays in the bucket (rare, acceptable).
    await payload.create({
      collection: 'contracts',
      data: { owner: user.id, version: AGREEMENT_VERSION, signedAt: signedAt.toISOString(), signedName, signedIp: ip },
      file: { data: Buffer.from(pdf), name: filename, mimetype: 'application/pdf', size: pdf.length },
      overrideAccess: true,
      req,
    })
    await payload.update({
      collection: 'users',
      id: user.id,
      data: { sellerAgreement: { version: AGREEMENT_VERSION, signedAt: signedAt.toISOString(), signedName, signedIp: ip } },
      overrideAccess: true,
      req,
    })
    return true
  })
  if (!signedNow) return { ok: true }
  const when = signedAt.toLocaleString('fr-FR', { timeZone: 'Africa/Porto-Novo', dateStyle: 'long', timeStyle: 'short' })
  await sendMailAfterResponse(payload, {
    to: user.email,
    firstName: user.firstName,
    subject: 'Ton engagement vendeur Footoovine',
    paragraphs: [
      `Tu as signé l’<strong>${escape(title)}</strong> (version ${AGREEMENT_VERSION}) le ${escape(when)}, au nom de <strong>${escape(signedName)}</strong>.`,
      'Ton contrat signé est en pièce jointe (PDF). Garde-le : il fait foi de ton engagement. Tu peux aussi le retrouver dans ton espace vendeur.',
      'Tu peux maintenant proposer ta première pièce.',
    ],
    button: { label: 'Proposer ma première pièce', path: '/compte/vendeur/proposer' },
    attachments: [{ filename: 'engagement-vendeur-footoovine.pdf', content: Buffer.from(pdf), contentType: 'application/pdf' }],
  })
  return { ok: true }
}

export type SellerContract = {
  id: string
  userId: string
  name: string
  email: string
  phone: string
  address: string
  identityStatus: string
  documentUrl: string
  pdfUrl: string
  version: string
  signedAt: string
  signedName: string
  current: boolean
}

// The « Contrats » tab: every signature kept, newest first. ID photos and PDFs are readable by 'articles' admins only.
export async function getSellerContractsAs(payload: Payload, admin: User | null): Promise<SellerContract[]> {
  if (!userHasPermission(admin, 'articles')) throw new Error('Accès réservé à l’équipe.')
  const { docs } = await payload.find({
    collection: 'contracts',
    sort: '-signedAt',
    depth: 2,
    limit: 0,
    overrideAccess: true,
  })
  return docs.flatMap((c) => {
    const u = typeof c.owner === 'object' ? c.owner : null
    if (!u) return []
    const doc = typeof u.identityDocument === 'object' ? u.identityDocument : null
    return {
      id: String(c.id),
      userId: String(u.id),
      name: [u.firstName, u.lastName].filter(Boolean).join(' ') || u.email,
      email: u.email,
      phone: u.phone ?? '',
      address: u.address ?? '',
      identityStatus: u.identityStatus ?? 'à fournir',
      documentUrl: doc?.url ?? '',
      pdfUrl: c.url ?? '',
      version: c.version,
      signedAt: c.signedAt,
      signedName: c.signedName,
      current: isCurrentAgreement(c.version),
    }
  })
}

// The seller's own signed PDFs, newest first (download link on the seller path page).
export async function getMyContractsAs(payload: Payload, user: User | null) {
  if (!user) return []
  const { docs } = await payload.find({
    collection: 'contracts',
    where: { owner: { equals: user.id } },
    sort: '-signedAt',
    depth: 0,
    limit: 20,
    user,
    overrideAccess: false,
  })
  return docs.map((c) => ({ version: c.version, signedAt: c.signedAt, url: c.url ?? '' }))
}
