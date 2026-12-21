import { escape, mailHtml } from '@/lib/email/send'

export { escape }

export const RESET_PATH = '/mot-de-passe/nouveau'
export const resetSubject = () => 'Choisis un nouveau mot de passe Footoovine'

// The link opens the site's own page (not /cms), which calls the resetPassword action.
export function resetEmailHTML({ token, user }: { token?: string; user?: { firstName?: string | null } } = {}) {
  return mailHtml({
    firstName: user?.firstName,
    paragraphs: ['Tu as demandé à changer ton mot de passe Footoovine. Clique sur le bouton ci-dessous (valable 1 heure) :'],
    button: { label: 'Choisir un nouveau mot de passe', path: `${RESET_PATH}?token=${encodeURIComponent(token ?? '')}` },
    footer: 'Si tu n’es pas à l’origine de cette demande, ignore cet e-mail : ton mot de passe ne change pas.',
  })
}
