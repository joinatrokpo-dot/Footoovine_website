import { readFile } from 'node:fs/promises'
import path from 'node:path'

import fontkit from '@pdf-lib/fontkit'
import { type PDFFont, type PDFImage, type PDFPage, PDFDocument, type RGB, rgb } from 'pdf-lib'

export type ContractPdfInput = {
  version: string
  // A point may hold **highlighted** parts (commission, 48 h), drawn as badges.
  points: string[]
  seller: { name: string; email: string; phone: string; address: string }
  signedName: string
  signedAt: Date
  signedIp: string | null
  signaturePng: Uint8Array
}

// Layout of the owner's model (pdf.html), drawn with pdf-lib: no headless browser on Vercel.
const hex = (h: string) =>
  rgb(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255)
const C = {
  primary: hex('#4B4163'),
  primaryLight: hex('#5F537D'),
  lavenderBg: hex('#F4EFF9'),
  lavender: hex('#DED0EC'),
  rose: hex('#F7E6EC'),
  roseBorder: hex('#E8D3DC'),
  ink: hex('#1E1A24'),
  muted: hex('#6B6573'),
  line: hex('#E2DCE8'),
  card: hex('#FAF9FC'),
  cardBorder: hex('#F0EDF5'),
  green: hex('#2E7D32'),
  white: rgb(1, 1, 1),
}

const MM = 72 / 25.4
const PAGE = { w: 595.28, h: 841.89 }
const M = { top: 18 * MM, side: 16 * MM, bottom: 16 * MM }
const W = PAGE.w - M.side * 2

// Fonts and logo are read from disk (next.config: outputFileTracingIncludes ships them to Vercel).
const ASSETS = path.join(process.cwd(), 'src/lib/pdf-assets')
const FILES = ['rubik-400.ttf', 'rubik-500.ttf', 'archivo-700.ttf', 'archivo-800.ttf', 'logo.png']
let assets: Promise<Buffer[]> | null = null
const loadAssets = () => {
  if (!assets) {
    assets = Promise.all(FILES.map((f) => readFile(path.join(ASSETS, f)))).catch((err) => {
      assets = null
      throw err
    })
  }
  return assets
}

export class SignatureImageError extends Error {
  constructor(cause: unknown) {
    super('Signature PNG illisible', { cause })
    this.name = 'SignatureImageError'
  }
}

type Fonts = { regular: PDFFont; medium: PDFFont; bold: PDFFont; black: PDFFont }

// The embedded fonts only cover Latin characters: anything else typed by a seller becomes « ? ».
const charSets = new WeakMap<PDFFont, Set<number>>()
function safe(font: PDFFont, text: string) {
  let known = charSets.get(font)
  if (!known) {
    known = new Set(font.getCharacterSet())
    charSets.set(font, known)
  }
  return [...text].map((ch) => (known.has(ch.codePointAt(0)!) ? ch : '?')).join('')
}

// French spacing: « », %, h, : never start a new line on their own.
const glue = (text: string) =>
  text
    .replace(/« /g, '«\u00a0')
    .replace(/ ([»%:;?!])/g, '\u00a0$1')
    .replace(/(\d) h\b/g, '$1\u00a0h')

// Rounded rectangle; (x, top) is its top-left corner.
function box(page: PDFPage, x: number, top: number, w: number, h: number, r: number, fill: RGB, border: RGB, borderWidth = 1) {
  const d = `M ${r} 0 H ${w - r} Q ${w} 0 ${w} ${r} V ${h - r} Q ${w} ${h} ${w - r} ${h} H ${r} Q 0 ${h} 0 ${h - r} V ${r} Q 0 0 ${r} 0 Z`
  page.drawSvgPath(d, { x, y: top, color: fill, borderColor: border, borderWidth })
}

// Uppercase labels with letter spacing (pdf-lib has no character spacing); returns the width drawn.
function spaced(page: PDFPage, text: string, x: number, y: number, size: number, font: PDFFont, color: RGB, spacing: number) {
  let cx = x
  for (const ch of safe(font, text)) {
    page.drawText(ch, { x: cx, y, size, font, color })
    cx += font.widthOfTextAtSize(ch, size) + spacing
  }
  return cx - x - spacing
}

type Word = { text: string; strong: boolean }

const BADGE_PAD = 3
// Space drawn after a word: none before a closing punctuation, room for the badge's padding around badges.
function gapAfter(line: Word[], i: number, space: number) {
  const w = line[i]
  const next = line[i + 1]
  if (!next) return 0
  const pad = (w.strong && !next.strong ? BADGE_PAD : 0) + (!w.strong && next.strong ? BADGE_PAD : 0)
  return (/^[.,)]/.test(next.text) ? 0 : space) + pad
}

// Splits a single word longer than the column width at character boundaries.
function splitLongWord(font: PDFFont, word: Word, size: number, width: number): Word[] {
  const avail = width - (word.strong ? BADGE_PAD * 2 : 0)
  if (avail <= 0 || font.widthOfTextAtSize(safe(font, word.text), size) <= avail) return [word]
  const parts: Word[] = []
  let cur = ''
  for (const ch of [...word.text]) {
    const next = cur + ch
    if (cur && font.widthOfTextAtSize(safe(font, next), size) > avail) {
      parts.push({ text: cur, strong: word.strong })
      cur = ch
    } else {
      cur = next
    }
  }
  if (cur) parts.push({ text: cur, strong: word.strong })
  return parts
}

// Splits the **badge** parts and wraps the words to the width.
function wrap(fonts: Fonts, text: string, size: number, width: number): Word[][] {
  const words: Word[] = []
  glue(text)
    .split('**')
    .forEach((part, i) =>
      part
        .split(/ +/)
        .filter(Boolean)
        .forEach((w) => words.push({ text: w, strong: i % 2 === 1 })),
    )
  const space = fonts.regular.widthOfTextAtSize(' ', size)
  const lines: Word[][] = [[]]
  let used = 0
  for (const raw of words) {
    const font = raw.strong ? fonts.medium : fonts.regular
    const chunks = splitLongWord(font, raw, size, width)
    for (const w of chunks) {
      const ww = font.widthOfTextAtSize(safe(font, w.text), size)
      const line = lines.at(-1)!
      const prev = line.at(-1)
      // Same spacing as drawWords: badge padding where a badge starts or ends, no space before « . ».
      const pad = (w.strong ? BADGE_PAD : 0) + (prev && prev.strong !== w.strong ? BADGE_PAD : 0)
      const gap = prev ? (/^[.,)]/.test(w.text) ? 0 : space) + pad : 0
      if (prev && used + gap + ww + (w.strong ? BADGE_PAD : 0) > width) {
        lines.push([w])
        used = ww + (w.strong ? BADGE_PAD : 0)
      } else {
        used += gap + ww
        line.push(w)
      }
    }
  }
  return lines
}

function drawWords(page: PDFPage, fonts: Fonts, lines: Word[][], x: number, top: number, size: number, leading: number) {
  const space = fonts.regular.widthOfTextAtSize(' ', size)
  lines.forEach((line, li) => {
    const baseline = top - size - li * leading
    let cx = x
    line.forEach((w, wi) => {
      const font = w.strong ? fonts.medium : fonts.regular
      const text = safe(font, w.text)
      const tw = font.widthOfTextAtSize(text, size)
      const gap = gapAfter(line, wi, space)
      if (w.strong) {
        // One badge across consecutive badge words of the line, padded on both ends.
        const first = !line[wi - 1]?.strong
        const last = !line[wi + 1]?.strong
        if (first && wi === 0) cx += BADGE_PAD
        page.drawRectangle({
          x: cx - (first ? BADGE_PAD : 0),
          y: baseline - 2.4,
          width: tw + (first ? BADGE_PAD : 0) + (last ? BADGE_PAD : gap),
          height: size + 3.6,
          color: C.primary,
        })
      }
      page.drawText(text, { x: cx, y: baseline, size, font, color: w.strong ? C.white : C.ink })
      cx += tw + gap
    })
  })
}

// The signed seller commitment (A4), with the drawn signature.
export async function contractPdf(input: ContractPdfInput): Promise<Uint8Array> {
  const [rubik, rubikMedium, archivoBold, archivoBlack, logoPng] = await loadAssets()
  const pdf = await PDFDocument.create()
  pdf.registerFontkit(fontkit)
  pdf.setTitle(`Engagement vendeur Footoovine — ${input.signedName}`)
  pdf.setAuthor('Footoovine')
  const fonts: Fonts = {
    regular: await pdf.embedFont(rubik, { subset: true }),
    medium: await pdf.embedFont(rubikMedium, { subset: true }),
    bold: await pdf.embedFont(archivoBold, { subset: true }),
    black: await pdf.embedFont(archivoBlack, { subset: true }),
  }
  const { regular, medium, bold, black } = fonts
  const logo: PDFImage = await pdf.embedPng(logoPng)
  let signature: PDFImage
  try {
    signature = await pdf.embedPng(input.signaturePng)
  } catch (err) {
    throw new SignatureImageError(err)
  }

  let page = pdf.addPage([PAGE.w, PAGE.h])
  let y = PAGE.h - M.top // top of the next block
  const x0 = M.side
  const ensure = (h: number) => {
    if (y - h < M.bottom + 30) {
      page = pdf.addPage([PAGE.w, PAGE.h])
      y = PAGE.h - M.top
    }
  }

  // Header: logo and slogan on the left, title and version on the right, thick plum rule under.
  const logoH = 24
  page.drawImage(logo, { x: x0, y: y - logoH, width: (logo.width / logo.height) * logoH, height: logoH })
  spaced(page, 'SHOP. SELL. SLAY.', x0, y - logoH - 13, 8, medium, C.primaryLight, 1)
  const title = 'ENGAGEMENT VENDEUR'
  page.drawText(title, { x: x0 + W - black.widthOfTextAtSize(title, 16), y: y - 26, size: 16, font: black, color: C.primary })
  const meta = `Version ${input.version} · Vide-grenier virtuel au Bénin`
  page.drawText(meta, { x: x0 + W - regular.widthOfTextAtSize(meta, 8), y: y - 39, size: 8, font: regular, color: C.muted })
  y -= logoH + 22
  page.drawRectangle({ x: x0, y: y - 3, width: W, height: 3, color: C.primary })
  y -= 3 + 12

  // « Le vendeur »: four fields on two columns.
  const { seller } = input
  const cells: [string, string][] = [
    ['Nom complet', seller.name],
    ['Téléphone', seller.phone],
    ['E-mail', seller.email],
    ['Adresse', seller.address],
  ]
  const colW = (W - 32 - 24) / 2
  const labelW = 68
  const rows = [cells.slice(0, 2), cells.slice(2)].map((row) =>
    row.map(([label, value]) => ({ label, lines: wrap(fonts, value || '—', 9, colW - labelW) })),
  )
  const rowH = rows.map((row) => Math.max(...row.map((c) => c.lines.length)) * 12.5)
  const sellerH = 12 + 18 + rowH[0] + 4 + rowH[1] + 8
  box(page, x0, y, W, sellerH, 7, C.lavenderBg, C.lavender)
  const titleW = spaced(page, 'LE VENDEUR', x0 + 16, y - 20, 8, bold, C.primary, 0.5)
  page.drawLine({ start: { x: x0 + 16 + titleW + 6, y: y - 17 }, end: { x: x0 + W - 16, y: y - 17 }, thickness: 1, color: C.lavender })
  let ry = y - 30
  rows.forEach((row, i) => {
    row.forEach((cell, j) => {
      const cx = x0 + 16 + j * (colW + 24)
      page.drawText(cell.label, { x: cx, y: ry - 9, size: 9, font: medium, color: C.primary })
      cell.lines.forEach((line, li) =>
        page.drawText(safe(regular, line.map((w) => w.text).join(' ')), {
          x: cx + labelW,
          y: ry - 9 - li * 12.5,
          size: 9,
          font: regular,
          color: C.ink,
        }),
      )
    })
    ry -= rowH[i] + 4
  })
  y -= sellerH + 14

  // The rules, one card each; the money rule (with **badges**) stands out in rose.
  page.drawText('Le vendeur s’engage à respecter les règles suivantes :', {
    x: x0,
    y: y - 10.5,
    size: 10.5,
    font: bold,
    color: C.primary,
  })
  y -= 10.5 + 10
  const textX = 12 + 15 + 10
  for (const [i, point] of input.points.entries()) {
    const lines = wrap(fonts, point, 8.5, W - textX - 12)
    const h = 8 + lines.length * 12 + 5
    ensure(h + 6)
    const highlight = point.includes('**')
    box(page, x0, y, W, h, 5, highlight ? C.rose : C.card, highlight ? C.roseBorder : C.cardBorder)
    page.drawCircle({ x: x0 + 19.5, y: y - 15.5, size: 7.5, color: C.primary })
    const n = String(i + 1)
    page.drawText(n, { x: x0 + 19.5 - bold.widthOfTextAtSize(n, 8) / 2, y: y - 18.4, size: 8, font: bold, color: C.white })
    drawWords(page, fonts, lines, x0 + textX, y - 6.5, 8.5, 12)
    y -= h + 5.5
  }
  y -= 8

  // Electronic signature: the proof on the left, the drawn signature on the right.
  const sigH = 100
  ensure(sigH)
  box(page, x0, y, W, sigH, 7, C.white, C.primary, 1.2)
  const leftW = ((W - 32 - 16) * 1.3) / 2.3
  page.drawText('SIGNATURE ÉLECTRONIQUE', { x: x0 + 16, y: y - 22, size: 10, font: bold, color: C.primary })
  const when = (opts: Intl.DateTimeFormatOptions) =>
    input.signedAt.toLocaleString('fr-FR', { timeZone: 'Africa/Porto-Novo', ...opts })
  const proof: [string, string, RGB?][] = [
    ['Signé par :', `« ${input.signedName} »`],
    ['Date :', when({ dateStyle: 'long' })],
    ['Heure :', `${when({ timeStyle: 'short' })} (heure du Bénin)`],
    ['Adresse IP :', input.signedIp ?? 'inconnue'],
    ['Pièce d’identité :', 'fournie à Footoovine', C.green],
  ]
  proof.forEach(([label, value, color], i) => {
    const py = y - 38 - i * 12
    page.drawText(label, { x: x0 + 16, y: py, size: 8, font: regular, color: C.muted })
    let v = safe(medium, value)
    while (v.length > 1 && medium.widthOfTextAtSize(v, 8) > leftW - 82) v = `${v.slice(0, -2)}…`
    page.drawText(v, { x: x0 + 16 + 82, y: py, size: 8, font: medium, color: color ?? C.ink })
  })
  const areaX = x0 + 16 + leftW + 8
  const sx = areaX + 16
  const sw = x0 + W - 16 - sx
  page.drawLine({ start: { x: areaX, y: y - 12 }, end: { x: areaX, y: y - sigH + 12 }, thickness: 1, color: C.line, dashArray: [3, 3] })
  const scale = Math.min(sw / signature.width, 44 / signature.height)
  const lineY = y - sigH + 26
  page.drawImage(signature, {
    x: sx + (sw - signature.width * scale) / 2,
    y: lineY + 4,
    width: signature.width * scale,
    height: signature.height * scale,
  })
  page.drawLine({ start: { x: sx + sw * 0.075, y: lineY }, end: { x: sx + sw * 0.925, y: lineY }, thickness: 1, color: C.primaryLight })
  const caption = 'SIGNATURE DU VENDEUR'
  const capW = medium.widthOfTextAtSize(caption, 7) + (caption.length - 1) * 0.4
  spaced(page, caption, sx + (sw - capW) / 2, lineY - 11, 7, medium, C.muted, 0.4)

  // Footer on every page.
  for (const p of pdf.getPages()) {
    p.drawLine({ start: { x: x0, y: M.bottom + 14 }, end: { x: x0 + W, y: M.bottom + 14 }, thickness: 1, color: C.line })
    p.drawText('Footoovine · footoovine@gmail.com · Cotonou, Bénin', { x: x0, y: M.bottom, size: 7.5, font: medium, color: C.muted })
    const right = 'Document généré automatiquement'
    p.drawText(right, { x: x0 + W - regular.widthOfTextAtSize(right, 7.5), y: M.bottom, size: 7.5, font: regular, color: C.muted })
  }

  return pdf.save()
}
