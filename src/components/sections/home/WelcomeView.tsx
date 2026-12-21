'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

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
  pepites = [],
}: {
  articles: CatalogArticle[]
  categories: { name: string }[]
  isAdmin: boolean
  pepites?: CatalogArticle[]
}) {
  const router = useRouter()
  const [tab, setTab] = useState<Tab>('Tout')
  const pepiteIdSet = new Set(pepites.map((p) => p.id))

  // Each time the site is opened (new tab or visit), the « Pépites du mois » intro comes first, once per visit.
  useEffect(() => {
    if (!sessionStorage.getItem(INTRO_SEEN_KEY)) router.replace('/bienvenue')
  }, [router])

  const matchesTab = (a: CatalogArticle) =>
    tab === 'Tout' || a.audience === tab || (tab !== 'Enfant' && a.audience === 'Mixte')
  const highlight = pepites[0] ?? articles[0]
  const otherPepites = pepites.slice(1)
  // The banner article is not repeated in the grid.
  const shown = articles.filter((a) => a.id !== highlight?.id && !pepiteIdSet.has(a.id) && matchesTab(a))
  // The first pépite is in the banner, not in the grid.
  const tabHasPepites = otherPepites.some(matchesTab)

  return (
    <div className="mx-auto max-w-6xl px-4 pt-5 sm:px-6 lg:px-8">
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
        </div>
      )}

      {otherPepites.length > 0 && (
        <section aria-labelledby="pepites-heading" className="mt-[22px]">
          <h2 id="pepites-heading" className="text-lg leading-6 text-[#1E1A24] sm:text-xl">
            Pépites du mois
          </h2>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {otherPepites.map((a, i) => (
              <ArticleCard key={`pepite-${a.id}`} article={a} eager={i < 2} />
            ))}
          </div>
        </section>
      )}

      {categories.length > 0 && (
        // Pill bar of categories: scrolls sideways on phones, wraps on larger screens (no hidden items for mouse users).
        <nav
          aria-label="Catégories"
          className="mt-[18px] flex items-center gap-2 rounded-[28px] border border-[#E6E1EC] bg-white p-1.5 shadow-[0_8px_24px_-16px_rgba(75,65,99,0.45)]"
        >
          <span className="hidden shrink-0 items-center gap-2 pr-1 pl-2.5 text-sm font-semibold text-[#4B4163] sm:flex">
            <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[#C2647F]" />
            Catégories
          </span>
          <ul className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto px-1 py-1 [scrollbar-width:none] sm:flex-wrap sm:overflow-visible [&::-webkit-scrollbar]:hidden">
            {categories.map((c) => (
              <li key={c.name} className="shrink-0">
                <Link
                  href={`/catalogue?categorie=${encodeURIComponent(c.name)}`}
                  className="flex min-h-10 items-center rounded-full px-3.5 text-sm font-medium whitespace-nowrap text-[#1E1A24] transition-colors hover:bg-[#F4F1F6] focus-visible:bg-[#F4F1F6] focus-visible:outline-offset-[-2px]"
                >
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
          <Link
            href="/catalogue"
            aria-label="Tout voir : catalogue"
            className="press flex min-h-10 shrink-0 items-center rounded-full bg-[#4B4163] px-4 text-sm font-semibold text-white hover:text-white focus-visible:outline-offset-[-3px] focus-visible:outline-white"
          >
            Tout voir
          </Link>
        </nav>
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
          aria-label={tab === 'Tout' ? 'Tout voir : articles' : `Tout voir : articles ${tab}`}
          className="py-[13px] text-[13px] text-[#6B6573] hover:text-[#1E1A24]"
        >
          Tout voir
        </Link>
      </div>

      {shown.length > 0 ? (
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {shown.map((a, i) => (
            <ArticleCard
              key={a.id}
              article={a}
              eager={otherPepites.length === 0 && i < 2}
            />
          ))}
        </div>
      ) : tabHasPepites ? null : (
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
