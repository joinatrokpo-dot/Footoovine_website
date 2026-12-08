import { notFound } from 'next/navigation'

import { ArticleDetailView } from '@/components/sections/article/ArticleDetailView'
import { getArticle } from '@/lib/data/catalog'

export const dynamic = 'force-dynamic'

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const article = await getArticle(id)
  if (!article) notFound()

  return <ArticleDetailView article={article} />
}
