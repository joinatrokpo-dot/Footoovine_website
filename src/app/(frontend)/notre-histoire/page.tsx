import type { Metadata } from 'next'

import { IntroLink } from '@/components/sections/intro/IntroLinks'

export const metadata: Metadata = {
  title: 'Notre histoire — Footoovine',
  description: 'Donne une seconde vie à tes vêtements. Shop. Sell. Slay.',
}

const PILLARS = [
  { word: 'Shop.', text: 'Des pièces uniques, vérifiées, payées en toute confiance.', color: 'text-[#1E1A24]' },
  { word: 'Sell.', text: 'Ce qui dort sur tes cintres peut te rapporter de l’argent.', color: 'text-[#4B4163]' },
  { word: 'Slay.', text: 'Porte ce qui te ressemble, sans acheter neuf.', color: 'text-[#9A4864]' },
]

// Histoire of the lavender prototype (design/lavande/Histoire.dc.html).
export default function NotreHistoirePage() {
  return (
    <div className="min-h-dvh overflow-hidden bg-[#FAF8F6]">
      <div className="fv-stagger flex min-h-dvh flex-col px-6 pt-14 pb-8">
        <div className="flex items-center justify-between">
          <span className="font-[family-name:var(--font-logo)] text-[30px] leading-[34px]">Footoovine</span>
          <IntroLink href="/" className="py-3.5 text-sm font-medium text-[#6B6573]">
            Passer
          </IntroLink>
        </div>

        <div aria-hidden="true" className="-mx-6 mt-[18px] flex h-14 items-center overflow-hidden bg-[#4B4163]">
          <div className="fv-marquee w-max font-[family-name:var(--font-display)] text-2xl leading-[56px] font-extrabold tracking-[-.01em] whitespace-nowrap text-white [font-stretch:112%]">
            SHOP · SELL · SLAY · SECONDE VIE · SHOP · SELL · SLAY · SECONDE VIE ·{' '}
          </div>
        </div>

        <h1 className="mt-[26px] text-[26px] leading-[30px]">Donne une seconde vie à tes vêtements.</h1>
        <p className="mt-2.5 text-[15px] leading-[22px] text-[#6B6573]">
          Ce que tu ne portes plus peut faire le bonheur d’une autre.
        </p>

        <div className="mt-[22px] flex flex-col">
          {PILLARS.map((p) => (
            <div key={p.word} className="border-t border-[#E6E1EC] pt-3.5 pb-3">
              <p className={`font-[family-name:var(--font-display)] text-[30px] leading-[34px] font-extrabold tracking-[-.01em] [font-stretch:112%] ${p.color}`}>
                {p.word}
              </p>
              <p className="mt-1 text-sm leading-5 text-[#4F4957]">{p.text}</p>
            </div>
          ))}
        </div>

        <IntroLink
          href="/"
          className="press mt-auto flex h-[52px] items-center justify-center rounded-full bg-[#4B4163] text-[15px] font-medium text-white hover:text-white"
        >
          Découvrir les pièces
        </IntroLink>
      </div>
    </div>
  )
}
