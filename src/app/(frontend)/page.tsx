import { userIsAdmin } from '@/access/isAdmin'
import { WelcomeView } from '@/components/sections/home/WelcomeView'
import { getCatalogArticlesWith } from '@/lib/data/catalog'
import { getSession } from '@/lib/payload'
import { getSettings } from '@/lib/settings'

export const dynamic = 'force-dynamic'

export default async function HomePage() {
  const { payload, user } = await getSession()
  const [articles, { commissionRate }] = await Promise.all([
    getCatalogArticlesWith(payload),
    getSettings(payload),
  ])

  return (
    <WelcomeView
      articleCount={articles.length}
      commissionRate={commissionRate}
      isAdmin={userIsAdmin(user)}
    />
  )
}
