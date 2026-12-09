'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

import { NotificationBell } from '@/components/layout/NotificationBell'
import { ArticleCard } from '@/components/sections/home/ArticleCard'
import type { CatalogArticle } from '@/lib/prototype-data'

const TABS = ['Tout', 'Femme', 'Homme', 'Enfant'] as const
type Tab = (typeof TABS)[number]
export const INTRO_SEEN_KEY = 'footoovine:intro-vue'

// Accueil of the lavender prototype (design/lavande/Accueil.dc.html).
export function WelcomeView({
  articles,
  categories,
  isAdmin,
}: {
  articles: CatalogArticle[]
  categories: { name: string }[]
  isAdmin: boolean
}) {
  const router = useRouter()
  const [tab, setTab] = useState<Tab>('Tout')

  // First visit: show the Shop. Sell. Slay. intro once.
  useEffect(() => {
    if (!localStorage.getItem(INTRO_SEEN_KEY)) router.replace('/bienvenue')
  }, [router])

  const [highlight] = articles
  const shown = articles.filter(
    (a) => tab === 'Tout' || a.audience === tab || (tab !== 'Enfant' && a.audience === 'Mixte'),
  )
  // A category chip shows the photo of its newest article.
  const cats = categories.map((c) => ({
    name: c.name,
    img: articles.find((a) => a.category === c.name)?.image,
  }))

  return (
    <div className="px-5 pt-14">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[13px] text-[#6B6573]">Bonjour</p>
          <p className="font-[family-name:var(--font-logo)] text-[30px] leading-9">Footoovine</p>
        </div>
        <div className="flex gap-2.5">
          <Link
            href="/catalogue"
            aria-label="Rechercher"
            className="press flex h-11 w-11 items-center justify-center rounded-full bg-white"
          >
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
          </Link>
          <NotificationBell knob />
        </div>
      </div>

      {highlight && (
        <div className="relative mt-[18px] flex h-[156px] overflow-hidden rounded-[28px] bg-[#4B4163] text-white">
          <div className="flex w-[190px] flex-col justify-between p-5">
            <div>
              <p className="text-[11px] font-semibold tracking-[.08em] text-[#F2C4D2] uppercase">Coup de cœur du mois</p>
              <p className="mt-1.5 line-clamp-2 font-[family-name:var(--font-display)] text-lg leading-6 font-extrabold tracking-[-.01em] [font-stretch:112%]">
                {highlight.title}
              </p>
            </div>
            <Link
              href={`/article/${highlight.id}`}
              prefetch
              className="press self-start rounded-full bg-[#BDB3D6] px-4 py-2.5 text-sm font-semibold text-[#1E1A24]"
            >
              Voir l’article
            </Link>
          </div>
          <div className="absolute top-0 right-0 h-[156px] w-[160px] overflow-hidden rounded-l-[80px]">
            <Image src={highlight.image} alt="" fill priority sizes="160px" className="object-cover" />
          </div>
          {/* Translucent like the photo buttons of the Fiche: back to the intro's picks of the month. */}
          <Link
            href="/bienvenue"
            aria-label="Revoir les pépites du mois"
            className="press absolute top-2.5 right-2.5 flex h-8 items-center gap-1 rounded-full border border-white/30 bg-[#1E1A24]/40 pr-2.5 pl-2 text-[11px] font-semibold text-white backdrop-blur-md"
          >
            <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 3c.6 4.2 2.8 6.4 7 7-4.2.6-6.4 2.8-7 7-.6-4.2-2.8-6.4-7-7 4.2-.6 6.4-2.8 7-7Z" />
            </svg>
            Pépites du mois
          </Link>
        </div>
      )}

      {cats.length > 0 && (
        <div className="-mx-5 mt-[18px] overflow-hidden px-5">
          <div className="fv-marquee flex w-max gap-2">
            {[...cats, ...cats].map((c, i) => (
              <Link
                key={`${c.name}-${i}`}
                href={`/catalogue?categorie=${encodeURIComponent(c.name)}`}
                aria-hidden={i >= cats.length ? true : undefined}
                tabIndex={i >= cats.length ? -1 : undefined}
                className="flex flex-none items-center gap-2 rounded-[14px] bg-white py-1.5 pr-3 pl-1.5 text-sm font-medium"
              >
                {c.img ? (
                  <Image src={c.img} alt="" width={34} height={34} className="h-[34px] w-[34px] rounded-[10px] object-cover" />
                ) : (
                  <span aria-hidden="true" className="h-[34px] w-[34px] rounded-[10px] bg-[#EEEAF4]" />
                )}
                {c.name}
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className="mt-[22px] flex items-center justify-between">
        <div role="tablist" aria-label="Rayons" className="flex gap-[18px]">
          {TABS.map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={`cursor-pointer border-b-2 py-3 text-sm ${
                tab === t ? 'border-[#1E1A24] font-semibold text-[#1E1A24]' : 'border-transparent text-[#6B6573]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <Link
          href={tab === 'Tout' ? '/catalogue' : `/catalogue?pour=${tab}`}
          className="py-[13px] text-[13px] text-[#6B6573] hover:text-[#1E1A24]"
        >
          Tout voir
        </Link>
      </div>

      {shown.length > 0 ? (
        <div className="mt-3 grid grid-cols-2 gap-3">
          {shown.map((a, i) => (
            <ArticleCard key={a.id} article={a} eager={i < 2} />
          ))}
        </div>
      ) : (
        <p className="mt-6 rounded-[22px] bg-white p-6 text-center text-sm text-[#6B6573]">
          Pas encore d’article ici. Reviens bientôt.
        </p>
      )}

      {isAdmin && (
        <Link
          href="/admin"
          className="mt-6 flex min-h-11 items-center justify-center rounded-full bg-white text-[13px] font-medium text-[#6B6573]"
        >
          Espace admin
        </Link>
      )}
    </div>
  )
}
