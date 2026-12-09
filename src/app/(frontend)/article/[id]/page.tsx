import { notFound } from 'next/navigation'

import { ArticleDetailView } from '@/components/sections/article/ArticleDetailView'
import { getArticleWith } from '@/lib/data/catalog'
import { getMySubmissionsAs } from '@/lib/data/seller'
import { getSession } from '@/lib/payload'

export const dynamic = 'force-dynamic'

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
