import type { Metadata } from 'next'
import Image from 'next/image'

import { IntroLink } from '@/components/sections/intro/IntroLinks'

export const metadata: Metadata = {
  title: 'Bienvenue — Footoovine',
  description: 'Shop. Sell. Slay. Donne une seconde vie à tes vêtements sur Footoovine.',
}

// Intro of the lavender prototype (design/lavande/Main.dc.html).
export default function BienvenuePage() {
  return (
    <div className="relative min-h-dvh overflow-hidden bg-[#FAF8F6]">
      <div aria-hidden="true" className="absolute top-[120px] -left-[60px] h-[34px] w-[560px] -rotate-[32deg] bg-[#BDB3D6] opacity-55" />
      <div aria-hidden="true" className="absolute top-[470px] -left-20 h-[30px] w-[560px] -rotate-[32deg] bg-[#D98FA6] opacity-45" />
      <div aria-hidden="true" className="absolute top-[300px] left-[180px] h-[26px] w-[360px] -rotate-[32deg] bg-[#BDB3D6] opacity-45" />

      <div className="fv-stagger relative flex min-h-dvh flex-col px-6 pt-14 pb-8">
        <div className="flex items-center justify-between">
          <span className="font-[family-name:var(--font-logo)] text-[26px] leading-[30px]">Footoovine</span>
          <IntroLink href="/" className="py-3.5 text-sm font-medium text-[#6B6573]">
            Passer
          </IntroLink>
        </div>

        <div className="mt-5 flex items-start gap-3.5">
          <div className="relative h-[226px] flex-1 overflow-hidden rounded-t-full rounded-b-[28px] bg-[#EEEAF4]">
            <Image src="/images/articles/robe-noire.jpg" alt="Robe longue noire" fill priority sizes="170px" className="object-cover" />
          </div>
          <div className="relative mt-[34px] h-[200px] flex-1 overflow-hidden rounded-full bg-[#EEEAF4]">
            <Image src="/images/articles/veste-cuir.jpg" alt="Veste en cuir marron" fill priority sizes="170px" className="object-cover" />
          </div>
        </div>
        <div className="relative mt-3.5 h-[176px] overflow-hidden rounded-[28px] bg-[#EEEAF4]">
          <Image src="/images/articles/gilet-bordeaux.jpg" alt="Gilet en maille bordeaux" fill sizes="390px" className="object-cover" />
        </div>

        <h1 className="mt-[22px] text-[40px] leading-10">
          Shop.
          <br />
          <span className="text-[#4B4163]">Sell.</span>
          <br />
          <span className="text-[#9A4864]">Slay.</span>
        </h1>
        <p className="mt-2.5 text-[15px] leading-[21px] text-[#6B6573]">Donne une seconde vie à tes vêtements.</p>
        <IntroLink
          href="/notre-histoire"
          className="mt-3.5 self-start rounded-full bg-[#F7E6EC] px-3.5 py-[15px] text-[11px] leading-[14px] font-semibold tracking-[.08em] text-[#9A4864] uppercase"
        >
          Seconde vie →
        </IntroLink>

        <div className="mt-auto flex items-center justify-between pt-6">
          <div aria-hidden="true" className="flex gap-1.5">
            <span className="h-1.5 w-[22px] rounded-[3px] bg-[#4B4163]" />
            <span className="h-1.5 w-1.5 rounded-[3px] bg-[#D6D0DD]" />
            <span className="h-1.5 w-1.5 rounded-[3px] bg-[#D6D0DD]" />
          </div>
          <IntroLink
            href="/notre-histoire"
            className="press rounded-[50%] border-[1.5px] border-[#1E1A24] px-[34px] py-3 text-base font-semibold"
          >
            Suivant
          </IntroLink>
        </div>
      </div>
    </div>
  )
}
