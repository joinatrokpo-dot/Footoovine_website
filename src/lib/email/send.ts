// ".js": also loaded outside Next (migrations, seed, Playwright), where bare 'next/server' does not resolve.
import { after } from 'next/server.js'
import type { Payload } from 'payload'

import { siteUrl } from '@/lib/site'

export const escape = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

type Mail = {
  to: string
  firstName?: string | null
  subject: string
  paragraphs: string[]
  button: { label: string; path: string }
  footer?: string
  attachments?: { filename: string; content: Buffer; contentType: string }[]
}

// Same look as the team e-mail (notifyAdminGranted). Paragraphs are HTML: escape user text before passing it.
export function mailHtml({ firstName, paragraphs, button, footer }: Omit<Mail, 'to' | 'subject' | 'attachments'>) {
  const name = firstName ? ` ${escape(firstName)}` : ''
  return `<!doctype html><html lang="fr"><body style="font-family:Arial,sans-serif;color:#1E1A24;line-height:1.5">
<p>Bonjour${name},</p>
${paragraphs.map((p) => `<p>${p}</p>`).join('\n')}
<p><a href="${siteUrl()}${button.path}" style="display:inline-block;background:#4B4163;color:#fff;padding:12px 20px;border-radius:999px;text-decoration:none;font-weight:bold">${button.label}</a></p>
<p style="font-size:13px;color:#6B6573">${footer ?? 'Shop. Sell. Slay. · Une question ? Réponds simplement à cet e-mail.'}</p>
</body></html>`
}

// A mail failure is logged and never undoes what caused it (login, publication, order).
export async function sendMail(payload: Payload, mail: Mail) {
  try {
    await payload.sendEmail({ to: mail.to, subject: mail.subject, html: mailHtml(mail), attachments: mail.attachments })
  } catch (err) {
    payload.logger.error({ err }, `E-mail « ${mail.subject} » non envoyé à ${mail.to}`)
  }
}

// Sends once the response is out, so a slow SMTP server never delays the visitor.
// `ready` (optional) is checked just before sending, after the request's transaction has committed.
export async function sendMailAfterResponse(payload: Payload, mail: Mail, ready?: () => Promise<boolean>) {
  const send = async () => {
    try {
      if (ready && !(await ready())) return
    } catch (err) {
      payload.logger.error({ err }, `E-mail « ${mail.subject} » non envoyé à ${mail.to}`)
      return
    }
    await sendMail(payload, mail)
  }
  try {
    after(send)
  } catch {
    // Outside a Next.js request (scripts, tests): send now, nothing to wait for.
    await sendMail(payload, mail)
  }
}
