import Image from 'next/image'

// Official wordmark. `signature` is the light version with « Vide grenier virtuel », for dark backgrounds.
export function BrandLogo({ signature = false, className }: { signature?: boolean; className?: string }) {
  return (
    <Image
      src={signature ? '/brand/logo-signature-clair.svg' : '/brand/logo.svg'}
      alt="Footoovine"
      width={976}
      height={signature ? 200 : 124}
      loading={signature ? 'lazy' : 'eager'}
      className={`h-auto max-w-full ${className ?? ''}`}
    />
  )
}
