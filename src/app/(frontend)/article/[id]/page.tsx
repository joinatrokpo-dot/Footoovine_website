import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { ArticleDetailView } from '@/components/sections/article/ArticleDetailView'
import { getArticleWith } from '@/lib/data/catalog'
import { getMySubmissionsAs } from '@/lib/data/seller'
import { getPayloadClient, getSession } from '@/lib/payload'
import { formatFcfa } from '@/lib/prototype-data'

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const article = await getArticleWith(await getPayloadClient(), id)
  if (!article) {
    return {
      title: 'Article introuvable — Footoovine',
      description: 'Cet article a peut-être trouvé une seconde vie ailleurs.',
    }
  }
  const price = formatFcfa(article.priceFcfa)
  const title = `${article.title} (${price}) — Footoovine`
  const description = [
    article.category,
    article.condition,
    article.size ? `Taille ${article.size}` : '',
    article.description || 'Article vérifié par l’équipe Footoovine avant mise en ligne.',
  ]
    .filter(Boolean)
    .join(' · ')
    .slice(0, 200)
  const firstPhoto = article.photos?.[0] || article.image

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'website',
      ...(firstPhoto ? { images: [{ url: firstPhoto, alt: article.title }] } : {}),
    },
  }
}

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const { payload, user } = await getSession()
  const article = await getArticleWith(payload, id)
  if (!article) notFound()

  const mySubmissions = user ? await getMySubmissionsAs(payload, user) : []
  const isOwnArticle = mySubmissions.some((s) => s.id === article.id)

  return <ArticleDetailView article={article} isOwnArticle={isOwnArticle} />
}
