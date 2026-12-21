'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'

import { ArticleCard } from '@/components/sections/home/ArticleCard'
import { useFootoovine } from '@/context/FootoovineContext'
import type { CatalogArticle } from '@/lib/prototype-data'

// Favoris of the lavender prototype (design/lavande/Favoris.dc.html).
export function FavoritesView({ articles }: { articles: CatalogArticle[] }) {
  const router = useRouter()
  const { user, favorites, addToCart, cartItems } = useFootoovine()
  const items = articles.filter((a) => favorites.includes(a.id))
  const n = items.length

  return (
    <div className="mx-auto max-w-5xl px-4 pt-6 sm:px-6 lg:px-8">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => router.back()}
          aria-label="Retour"
          className="press flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-white"
        >
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="m15 5-7 7 7 7" />
          </svg>
        </button>
        <span className="text-sm font-semibold">Mon compte</span>
        <span aria-hidden="true" className="w-11" />
      </div>
      <h1 className="mt-[18px] text-[28px] leading-[34px]">Mes coups de cœur</h1>
      <p className="mt-1 text-sm text-[#6B6573]">{n === 0 ? 'Aucun article' : n === 1 ? '1 article' : `${n} articles`}</p>

      {n === 0 ? (
        <div className="mt-10 rounded-[28px] bg-white px-6 py-8 text-center">
          <div aria-hidden="true" className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#F7E6EC]">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#9A4864" strokeWidth="1.8" strokeLinejoin="round">
              <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />
            </svg>
          </div>
          <p className="mt-4 font-[family-name:var(--font-display)] text-xl leading-7 font-extrabold tracking-[-.01em] [font-stretch:112%]">
            Tu n’as pas encore de coup de cœur.
          </p>
          <p className="mt-1.5 text-sm leading-5 text-[#6B6573]">Touche le cœur d’un article pour le retrouver ici.</p>
          <Link href="/catalogue" className="press mt-[18px] inline-flex min-h-12 items-center justify-center rounded-full bg-[#4B4163] px-[22px] text-[15px] font-semibold text-white hover:text-white">
            Découvrir le catalogue
          </Link>
        </div>
      ) : (
        <div className="mt-[18px] grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {items.map((a, i) => {
            const inCart = Boolean(user) && cartItems.some((c) => c.id === a.id)
            return (
              <ArticleCard key={a.id} article={a} eager={i < 2}>
                {!user?.isAdmin && (
                  <button
                    type="button"
                    onClick={() => (inCart ? router.push('/panier') : addToCart(a))}
                    className="press mx-1 mt-2.5 flex h-11 w-[calc(100%-8px)] cursor-pointer items-center justify-center rounded-full border-[1.5px] border-[#1E1A24] text-[13px] font-semibold"
                  >
                    {inCart ? 'Voir le panier' : 'Ajouter au panier'}
                  </button>
                )}
              </ArticleCard>
            )
          })}
        </div>
      )}
    </div>
  )
}
