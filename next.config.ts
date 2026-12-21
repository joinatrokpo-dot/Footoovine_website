import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // Sortie standalone pour l'image Docker ; Vercel utilise son propre format.
  output: process.env.VERCEL ? undefined : 'standalone',
  // sharp est un module natif : il doit rester externe au bundle serveur.
  serverExternalPackages: ['sharp'],
  // Fichiers de développement inutiles dans l'image de production.
  outputFileTracingExcludes: {
    '*': ['./*.md', './*.pdf', './tests/**', './seed/**', './docs/**', './Dockerfile', './docker-compose.yml'],
  },
  // Fonts and logo of the signed seller contract, read from disk by lib/contractPdf.ts.
  outputFileTracingIncludes: { '/*': ['./src/lib/pdf-assets/**/*'] },
  // Photos are shrunk in the browser (shrinkPhoto) and must stay under Vercel's 4.5 MB request cap.
  experimental: { serverActions: { bodySizeLimit: '4mb' } },
  images: {
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [360, 414, 640, 768, 1024, 1280, 1600],
  },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
