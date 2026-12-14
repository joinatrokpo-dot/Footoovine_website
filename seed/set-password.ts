import { createInterface } from 'node:readline'

import { getPayload } from 'payload'

import config from '@payload-config'

// EMAIL=a@x.com pnpm set-password   → asks the new password (hidden), then sets it.
// For when no reset e-mail can be sent (no SMTP in local dev).
const email = (process.env.EMAIL ?? '').trim().toLowerCase()
if (!email) throw new Error('EMAIL est vide.')

const askHidden = (question: string) =>
  new Promise<string>((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true })
    const write = (rl as unknown as { _writeToOutput: (s: string) => void })
    write._writeToOutput = (s) => {
      if (s.includes(question)) process.stdout.write(s)
    }
    rl.question(question, (answer) => {
      rl.close()
      process.stdout.write('\n')
      resolve(answer)
    })
  })

// NEW_PASSWORD skips the prompt (e.g. NEW_PASSWORD="$SEED_ADMIN_PASSWORD").
const password = process.env.NEW_PASSWORD ?? (await askHidden('Nouveau mot de passe : '))
if (password.length < 8) throw new Error('8 caractères au minimum.')
if (!process.env.NEW_PASSWORD && (await askHidden('Confirme-le : ')) !== password)
  throw new Error('Les deux mots de passe diffèrent.')

const payload = await getPayload({ config })
const { docs } = await payload.find({ collection: 'users', where: { email: { equals: email } }, limit: 1 })
if (!docs[0]) throw new Error(`Aucun compte pour ${email}.`)

await payload.update({ collection: 'users', id: docs[0].id, data: { password } })
await payload.login({ collection: 'users', data: { email, password } })
console.log(`Mot de passe changé et connexion vérifiée pour ${email}.`)
process.exit(0)
