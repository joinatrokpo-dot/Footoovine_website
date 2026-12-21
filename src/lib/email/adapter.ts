import { nodemailerAdapter } from '@payloadcms/email-nodemailer'
import type { EmailAdapter } from 'payload'

const from = {
  defaultFromAddress: process.env.SMTP_FROM_ADDRESS || 'no-reply@footoovine.com',
  defaultFromName: process.env.SMTP_FROM_NAME || 'Footoovine',
}

// Development only: every e-mail is posted to an n8n webhook, to read it in n8n's executions.
const n8nPreview =
  (url: string): EmailAdapter =>
  () => ({
    name: 'n8n-preview',
    ...from,
    sendEmail: async (message) => {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          from: message.from ?? `${from.defaultFromName} <${from.defaultFromAddress}>`,
          to: message.to,
          subject: message.subject,
          html: message.html,
          text: message.text,
        }),
      })
      if (!res.ok) throw new Error(`Aperçu n8n : ${res.status} ${res.statusText}`)
      return { ok: true }
    },
  })

// SMTP in production (as SBTF). Without SMTP_HOST: n8n preview in development, else Payload prints e-mails to the console.
export function emailAdapter() {
  if (process.env.SMTP_HOST) {
    return nodemailerAdapter({
      ...from,
      transportOptions: {
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 587),
        secure: Number(process.env.SMTP_PORT) === 465,
        // A slow SMTP server must never hold a login, a validation or an order for minutes.
        dnsTimeout: 10_000,
        connectionTimeout: 10_000,
        greetingTimeout: 10_000,
        socketTimeout: 15_000,
        auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD } : undefined,
      },
    })
  }
  const webhook = process.env.N8N_EMAIL_WEBHOOK_URL
  if (webhook && process.env.NODE_ENV !== 'production') return n8nPreview(webhook)
  return undefined
}
