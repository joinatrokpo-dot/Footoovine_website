import type { Metadata } from 'next'
import Image from 'next/image'

import { BrandLogo } from '@/components/layout/BrandLogo'
import { IntroLink } from '@/components/sections/intro/IntroLinks'
import { getPepitesWith } from '@/lib/data/catalog'
import { getPayloadClient } from '@/lib/payload'

export const dynamic = 'force-dynamic'

// Shown until the team picks its « Pépites du mois » in /admin (or when fewer than 3 are still for sale).
const EXAMPLES = [
  { image: '/images/articles/robe-noire.jpg', alt: 'Robe longue noire' },
  { image: '/images/articles/veste-cuir.jpg', alt: 'Veste en cuir marron' },
  { image: '/images/articles/gilet-bordeaux.jpg', alt: 'Gilet en maille bordeaux' },
]

export const metadata: Metadata = {
  title: 'Bienvenue — Footoovine',
  description: 'Shop. Sell. Slay. Donne une seconde vie à tes vêtements sur Footoovine.',
}

// Intro of the lavender prototype (design/lavande/Main.dc.html).
export default async function BienvenuePage() {
  // First page of every visit: if the database does not answer, the examples still show.
  const pepites = await getPayloadClient()
    .then(getPepitesWith)
    .catch((err) => {
      console.error('Pépites du mois illisibles', err)
      return []
    })
  const slots = EXAMPLES.map((ex, i) =>
    pepites[i]?.image ? { image: pepites[i].image, alt: pepites[i].title, href: `/article/${pepites[i].id}` } : ex,
  )
  const pick = (i: number, className: string, sizes: string, priority = false) => {
    const slot = slots[i]
    const img = <Image src={slot.image} alt={slot.alt} fill priority={priority} sizes={sizes} className="object-cover" />
    return 'href' in slot ? (
      <IntroLink href={slot.href} className={`${className} block`}>
        {img}
      </IntroLink>
    ) : (
      <div className={className}>{img}</div>
    )
  }

  return (
    <div className="relative min-h-dvh overflow-hidden bg-[#FAF8F6]">
      <div aria-hidden="true" className="absolute top-[120px] -left-[60px] h-[34px] w-[560px] -rotate-[32deg] bg-[#BDB3D6] opacity-55" />
      <div aria-hidden="true" className="absolute top-[470px] -left-20 h-[30px] w-[560px] -rotate-[32deg] bg-[#D98FA6] opacity-45" />
      <div aria-hidden="true" className="absolute top-[300px] left-[180px] h-[26px] w-[360px] -rotate-[32deg] bg-[#BDB3D6] opacity-45" />

      <div className="fv-stagger relative flex min-h-dvh flex-col px-6 pt-14 pb-8">
        <div className="flex items-center justify-between gap-2">
          <BrandLogo className="w-[170px]" />
          <IntroLink
            href="/"
            className="inline-flex min-h-11 items-center rounded-full bg-[#FAF8F6]/80 px-3 text-sm font-medium text-[#4B4163] backdrop-blur-[2px]"
          >
            Passer
          </IntroLink>
        </div>

        <div className="mt-5 flex items-start gap-3.5">
          {pick(0, 'relative h-[226px] flex-1 overflow-hidden rounded-t-full rounded-b-[28px] bg-[#EEEAF4]', '170px', true)}
          {pick(1, 'relative mt-[34px] h-[200px] flex-1 overflow-hidden rounded-full bg-[#EEEAF4]', '170px', true)}
        </div>
        {pick(2, 'relative mt-3.5 h-[176px] overflow-hidden rounded-[28px] bg-[#EEEAF4]', '390px')}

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
