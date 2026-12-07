import { ShoppingBag } from 'lucide-react'

interface BrandLogoProps {
  compact?: boolean
}

/**
 * Logo Footoovine.
 * Prêt à accueillir les fichiers IMG_607753.jpg / IMG_607754.jpg dans public/brand/.
 */
export function BrandLogo({ compact = false }: BrandLogoProps) {
  return (
    <div className="inline-flex items-center gap-3">
      <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[#7C3AED] text-white shadow-sm shadow-[#7C3AED]/20">
        <span
          aria-hidden="true"
          className="absolute -top-2 -right-2 h-6 w-6 rounded-full bg-[#9461F5]/60"
        />
        <span
          aria-hidden="true"
          className="absolute -bottom-2 -left-2 h-5 w-5 rounded-full bg-[#EC4899]/50"
        />
        <ShoppingBag className="relative z-10 h-5 w-5" strokeWidth={2.2} />
      </div>
      {!compact && (
        <div className="flex flex-col leading-none">
          <span className="text-lg font-extrabold tracking-tight text-[#2E1065]">
            Footoovine
          </span>
          <span className="mt-0.5 text-xs font-medium text-[#6B6880]">
            Vide-grenier local
          </span>
        </div>
      )}
    </div>
  )
}
