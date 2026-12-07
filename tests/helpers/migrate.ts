import { execFileSync } from 'node:child_process'

// Bring footoovine_test up to date with the same migrations as production before any test runs.
export default function setup() {
  if (!process.env.DATABASE_URL?.includes('footoovine_test')) {
    throw new Error('Les tests doivent tourner sur la base footoovine_test')
  }
  execFileSync('pnpm', ['payload', 'migrate'], { stdio: 'inherit', env: process.env })
}
