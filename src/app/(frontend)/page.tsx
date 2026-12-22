import type { Metadata } from 'next'

import { userIsAdmin } from '@/access/isAdmin'
import { WelcomeView } from '@/components/sections/home/WelcomeView'
import { getCatalogArticlesWith, getCategoriesWith, getPepitesWith } from '@/lib/data/catalog'
import { getSession } from '@/lib/payload'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Accueil — Footoovine',
  description:
    'Le vide-grenier en ligne du Bénin : des pièces vérifiées, une seconde vie pour ton dressing.',
}

export default async function HomePage() {
  const { payload, user } = await getSession()
  const [articles, categories, pepites] = await Promise.all([
    getCatalogArticlesWith(payload, { sort: 'recents' }),
    getCategoriesWith(payload),
    getPepitesWith(payload).catch((err) => {
      console.error('Pépites du mois illisibles', err)
      return []
    }),
  ])

  return (
    <WelcomeView
      articles={articles}
      categories={categories}
      isAdmin={userIsAdmin(user)}
      pepites={pepites}
    />
  )
}
