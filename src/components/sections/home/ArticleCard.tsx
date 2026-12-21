'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState, type ReactNode } from 'react'

import { useFootoovine } from '@/context/FootoovineContext'
import { formatFcfa, type CatalogArticle } from '@/lib/prototype-data'

export function HeartIcon({
  filled,
  size = 18,
  pop = false,
  onAnimationEnd,
}: {
  filled: boolean
  size?: number
  pop?: boolean
  onAnimationEnd?: () => void
}) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? '#D98FA6' : 'none'}
      stroke={filled ? '#9A4864' : '#1E1A24'}
      strokeWidth="1.8"
      strokeLinejoin="round"
      onAnimationEnd={onAnimationEnd}
      className={`ftv-heart-svg${pop ? ' ftv-heart-pop' : ''}`}
    >
      <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />
    </svg>
  )
}

// White card of the lavender prototype: photo, heart, title, price.
export function ArticleCard({
  article,
  eager = false,
  isPepite = false,
  children,
}: {
  article: CatalogArticle
  eager?: boolean
  isPepite?: boolean
  children?: ReactNode
}) {
  const { favorites, toggleFavorite } = useFootoovine()
  const fav = favorites.includes(article.id)
  const [heartPop, setHeartPop] = useState(false)

  return (
    <div className="ftv-card rounded-[22px] bg-white px-1.5 pt-1.5 pb-3">
      <div className="relative">
        <Link href={`/article/${article.id}`} prefetch className="relative block h-[150px] overflow-hidden rounded-[18px] bg-[#EEEAF4]">
          <Image
            src={article.image || '/images/articles/chemise-bleue.jpg'}
            alt={article.title}
            fill
            loading={eager ? 'eager' : 'lazy'}
            sizes="200px"
            className="ftv-card-img object-cover"
          />
        </Link>
        <button
          type="button"
          onClick={() => {
            setHeartPop(!fav)
            toggleFavorite(article.id)
          }}
          aria-label={fav ? 'Retirer des coups de cœur' : 'Ajouter aux coups de cœur'}
          aria-pressed={fav}
          className="press absolute top-1.5 right-1.5 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-white"
        >
          <HeartIcon filled={fav} pop={heartPop} onAnimationEnd={() => setHeartPop(false)} />
        </button>
        {isPepite && (
          <span className="pointer-events-none absolute bottom-2 left-2 inline-flex max-w-[calc(100%-16px)] items-center gap-1 rounded-full bg-[#4B4163] px-2.5 py-1 text-[11px] leading-none font-bold text-white shadow-sm ring-1 ring-white/25">
            <span aria-hidden="true">✦</span>
            <span>Pépite du mois</span>
          </span>
        )}
      </div>
      <Link href={`/article/${article.id}`} prefetch className="block">
        <p className="mx-1.5 mt-2.5 truncate text-sm leading-[18px]">{article.title}</p>
        <p className="mx-1.5 mt-0.5 text-[15px] font-semibold">{formatFcfa(article.priceFcfa)}</p>
      </Link>
      {children}
    </div>
  )
}
