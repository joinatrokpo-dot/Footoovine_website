const escape = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

export const RESET_PATH = '/mot-de-passe/nouveau'
export const resetSubject = () => 'Choisis un nouveau mot de passe Footoovine'

// The link opens the site's own page (not /cms), which calls the resetPassword action.
export function resetEmailHTML({ token, user }: { token?: string; user?: { firstName?: string | null } } = {}) {
  const site = (process.env.SITE_URL || 'http://localhost:3004').replace(/\/$/, '')
  const link = `${site}${RESET_PATH}?token=${encodeURIComponent(token ?? '')}`
  const name = user?.firstName ? ` ${escape(user.firstName)}` : ''
  return `<!doctype html><html lang="fr"><body style="font-family:Arial,sans-serif;color:#2E1065;line-height:1.5">
<p>Bonjour${name},</p>
<p>Tu as demandé à changer ton mot de passe Footoovine. Clique sur le lien ci-dessous (valable 1 heure) :</p>
<p><a href="${link}" style="display:inline-block;background:#7C3AED;color:#fff;padding:12px 20px;border-radius:999px;text-decoration:none;font-weight:bold">Choisir un nouveau mot de passe</a></p>
<p style="font-size:13px;color:#6B6880">Si tu n'es pas à l'origine de cette demande, ignore cet e-mail : ton mot de passe ne change pas.</p>
</body></html>`
}
