'use client'

import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'

import { type CatalogFilters } from '@/components/sections/home/CatalogSection'
import {
  DELIVERY_FEE_FCFA,
  INITIAL_ARTICLES,
  INITIAL_ORDERS,
  INITIAL_SELLER_SUBMISSIONS,
  type ArticleCondition,
  type ArticleStatus,
  type CatalogArticle,
  type CategoryName,
  type OrderRecord,
  type SellerSubmission,
} from '@/lib/prototype-data'

export const DEFAULT_FILTERS: CatalogFilters = {
  category: 'Toutes',
  condition: 'Tout',
  size: 'Toutes',
  minPrice: '',
  maxPrice: '',
  sort: 'recent',
}

interface ReportRecord {
  id: string
  articleTitle: string
  sellerLabel: string
  reason: string
}

interface FootoovineContextValue {
  commissionRate: number
  setCommissionRate: (rate: number) => void
  articles: CatalogArticle[]
  filteredArticles: CatalogArticle[]
  submissions: SellerSubmission[]
  orders: OrderRecord[]
  reports: ReportRecord[]
  searchQuery: string
  setSearchQuery: (q: string) => void
  filters: CatalogFilters
  setFilters: (f: CatalogFilters) => void
  resetFilters: () => void
  favorites: string[]
  favoritesOnly: boolean
  setFavoritesOnly: (val: boolean | ((prev: boolean) => boolean)) => void
  toggleFavorite: (articleId: string) => void
  cartItems: CatalogArticle[]
  cartOpen: boolean
  setCartOpen: (open: boolean) => void
  addToCart: (article: CatalogArticle) => void
  removeFromCart: (articleId: string) => void
  selectedArticle: CatalogArticle | null
  setSelectedArticle: (article: CatalogArticle | null) => void
  unreadNotificationsCount: number
  confirmOrder: (deliveryInfo: {
    fullName: string
    phone: string
    address: string
    notes: string
  }) => void
  reportSeller: (article: CatalogArticle, reason: string) => void
  submitBuyerReturn: (
    orderId: string,
    choice: 'ok' | 'issue' | 'not_received',
    claim?: { reason: string; description: string; photoAttached: boolean },
  ) => void
  sellerSubmitArticle: (draft: {
    title: string
    category: CategoryName
    priceFcfa: number
    condition: ArticleCondition
    size?: string
    description: string
  }) => void
  sellerMarkDeliverySent: (submissionId: string) => void
  adminUpdateSubmissionStatus: (
    submissionId: string,
    status: ArticleStatus,
    feedback?: string,
  ) => void
  adminResolveOrderPayout: (orderId: string, action: 'release' | 'refund') => void
  toastMessage: string | null
}

const FootoovineContext = createContext<FootoovineContextValue | null>(null)

export function FootoovineProvider({ children }: { children: ReactNode }) {
  const [commissionRate, setCommissionRate] = useState<number>(30)
  const [articles, setArticles] = useState<CatalogArticle[]>(INITIAL_ARTICLES)
  const [submissions, setSubmissions] = useState<SellerSubmission[]>(INITIAL_SELLER_SUBMISSIONS)
  const [orders, setOrders] = useState<OrderRecord[]>(INITIAL_ORDERS)
  const [reports, setReports] = useState<ReportRecord[]>([])

  const [searchQuery, setSearchQuery] = useState('')
  const [filters, setFilters] = useState<CatalogFilters>(DEFAULT_FILTERS)
  const [favorites, setFavorites] = useState<string[]>(['art-2'])
  const [favoritesOnly, setFavoritesOnly] = useState(false)
  const [cartItems, setCartItems] = useState<CatalogArticle[]>([])

  const [selectedArticle, setSelectedArticle] = useState<CatalogArticle | null>(null)
  const [cartOpen, setCartOpen] = useState(false)
  const [toastMessage, setToastMessage] = useState<string | null>(null)

  const showToast = (msg: string) => {
    setToastMessage(msg)
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr))
    }, 3500)
  }

  const filteredArticles = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    const min = filters.minPrice !== '' ? Number(filters.minPrice) : null
    const max = filters.maxPrice !== '' ? Number(filters.maxPrice) : null

    const matching = articles.filter((item) => {
      if (favoritesOnly && !favorites.includes(item.id)) return false
      if (filters.category !== 'Toutes' && item.category !== filters.category) return false
      if (filters.condition !== 'Tout' && item.condition !== filters.condition) return false
      if (filters.size !== 'Toutes' && item.size !== filters.size) return false
      if (min !== null && !Number.isNaN(min) && item.priceFcfa < min) return false
      if (max !== null && !Number.isNaN(max) && item.priceFcfa > max) return false
      if (query) {
        const hay = `${item.title} ${item.category} ${item.description}`.toLowerCase()
        if (!hay.includes(query)) return false
      }
      return true
    })

    return [...matching].sort((a, b) => {
      if (filters.sort === 'price-asc') return a.priceFcfa - b.priceFcfa
      if (filters.sort === 'price-desc') return b.priceFcfa - a.priceFcfa
      return b.createdAtOrder - a.createdAtOrder
    })
  }, [articles, favorites, favoritesOnly, filters, searchQuery])

  const unreadNotificationsCount = orders.filter(
    (o) => o.deliverySentHoursAgo >= 6 && !o.buyerReturnChoice,
  ).length

  const resetFilters = () => {
    setFilters(DEFAULT_FILTERS)
    setSearchQuery('')
    setFavoritesOnly(false)
  }

  const toggleFavorite = (articleId: string) => {
    setFavorites((prev) =>
      prev.includes(articleId) ? prev.filter((id) => id !== articleId) : [...prev, articleId],
    )
  }

  const addToCart = (article: CatalogArticle) => {
    if (cartItems.some((i) => i.id === article.id)) {
      setCartOpen(true)
      return
    }
    setCartItems((prev) => [...prev, article])
    showToast(`« ${article.title} » ajouté au panier.`)
  }

  const removeFromCart = (articleId: string) => {
    setCartItems((prev) => prev.filter((item) => item.id !== articleId))
  }

  const confirmOrder = (deliveryInfo: {
    fullName: string
    phone: string
    address: string
    notes: string
  }) => {
    const newOrders: OrderRecord[] = cartItems.map((item, idx) => ({
      id: `CMD-2026-0${15 + orders.length + idx}`,
      articleTitle: item.title,
      priceFcfa: item.priceFcfa,
      deliveryFeeFcfa: idx === 0 ? DELIVERY_FEE_FCFA : 0,
      buyerName: deliveryInfo.fullName,
      sellerLabel: item.sellerLabel,
      city: deliveryInfo.address,
      statusLabel: 'Paiement validé — vendeur informé pour remise au livreur',
      deliverySentHoursAgo: 0,
      payoutStatus: 'En attente du retour',
    }))

    setOrders((prev) => [...newOrders, ...prev])
    setCartItems([])
    setCartOpen(false)
    showToast('Commande enregistrée et transmise à Footoovine.')
  }

  const reportSeller = (article: CatalogArticle, reason: string) => {
    setReports((prev) => [
      {
        id: `rep-${Date.now()}`,
        articleTitle: article.title,
        sellerLabel: article.sellerLabel,
        reason,
      },
      ...prev,
    ])
    showToast('Signalement envoyé à l’équipe Footoovine.')
  }

  const submitBuyerReturn = (
    orderId: string,
    choice: 'ok' | 'issue' | 'not_received',
    claim?: { reason: string; description: string; photoAttached: boolean },
  ) => {
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id !== orderId) return order
        if (choice === 'ok') {
          return {
            ...order,
            buyerReturnChoice: 'ok',
            statusLabel: 'Colis reçu et confirmé par l’acheteur',
            payoutStatus: 'Reversement déclenché',
          }
        }
        if (choice === 'issue') {
          return {
            ...order,
            buyerReturnChoice: 'issue',
            claimReason: claim?.reason,
            claimDescription: claim?.description,
            statusLabel: 'Réclamation ouverte par l’acheteur',
            payoutStatus: 'Suspendu (réclamation)',
          }
        }
        return {
          ...order,
          buyerReturnChoice: 'not_received',
          statusLabel: 'Alerte non-réception signalée à Footoovine',
          payoutStatus: 'Suspendu (non-réception)',
        }
      }),
    )
    showToast(
      choice === 'ok'
        ? 'Merci ! Reversement vendeur déclenché.'
        : 'Signalement enregistré. Reversement suspendu pendant vérification.',
    )
  }

  const sellerSubmitArticle = (draft: {
    title: string
    category: CategoryName
    priceFcfa: number
    condition: ArticleCondition
    size?: string
    description: string
  }) => {
    const newSubmission: SellerSubmission = {
      id: `sub-${Date.now()}`,
      title: draft.title,
      category: draft.category,
      priceFcfa: draft.priceFcfa,
      condition: draft.condition,
      size: draft.size,
      description: draft.description,
      image: '/images/articles/chemise-lin.jpg',
      status: 'En attente de validation',
    }
    setSubmissions((prev) => [newSubmission, ...prev])
    showToast('Article soumis à Footoovine pour validation.')
  }

  const sellerMarkDeliverySent = (submissionId: string) => {
    setSubmissions((prev) =>
      prev.map((sub) => (sub.id === submissionId ? { ...sub, deliveryMarkedSent: true } : sub)),
    )
    setOrders((prev) =>
      prev.map((o) =>
        o.id === 'CMD-2026-013'
          ? {
              ...o,
              deliverySentHoursAgo: 6,
              statusLabel: 'Livraison envoyée — notification retour acheteur active (48 h)',
            }
          : o,
      ),
    )
    showToast('Remise au coursier confirmée. Fenêtre de retour 48 h initialisée.')
  }

  const adminUpdateSubmissionStatus = (
    submissionId: string,
    status: ArticleStatus,
    feedback?: string,
  ) => {
    setSubmissions((prev) =>
      prev.map((sub) => {
        if (sub.id !== submissionId) return sub
        if (status === 'Publié' && !articles.some((a) => a.title === sub.title)) {
          setArticles((curr) => [
            {
              id: `art-${Date.now()}`,
              title: sub.title,
              category: sub.category,
              priceFcfa: sub.priceFcfa,
              condition: sub.condition,
              size: sub.size,
              description: sub.description,
              detailsNote: 'Validé et publié par l’équipe Footoovine.',
              image: sub.image,
              sellerLabel: 'Vendeur vérifié',
              city: 'Cotonou',
              createdAtOrder: curr.length + 1,
            },
            ...curr,
          ])
        }
        return { ...sub, status, adminFeedback: feedback }
      }),
    )
    showToast(`Statut mis à jour : ${status}.`)
  }

  const adminResolveOrderPayout = (orderId: string, action: 'release' | 'refund') => {
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id !== orderId) return order
        return action === 'release'
          ? {
              ...order,
              statusLabel: 'Résolu par Footoovine — reversement effectué',
              payoutStatus: 'Reversement déclenché',
            }
          : {
              ...order,
              statusLabel: 'Commande annulée / remboursée à l’acheteur',
              payoutStatus: 'Suspendu (réclamation)',
            }
      }),
    )
    showToast(
      action === 'release'
        ? 'Reversement vendeur déclenché.'
        : 'Remboursement acheteur enregistré.',
    )
  }

  return (
    <FootoovineContext.Provider
      value={{
        commissionRate,
        setCommissionRate,
        articles,
        filteredArticles,
        submissions,
        orders,
        reports,
        searchQuery,
        setSearchQuery,
        filters,
        setFilters,
        resetFilters,
        favorites,
        favoritesOnly,
        setFavoritesOnly,
        toggleFavorite,
        cartItems,
        cartOpen,
        setCartOpen,
        addToCart,
        removeFromCart,
        selectedArticle,
        setSelectedArticle,
        unreadNotificationsCount,
        confirmOrder,
        reportSeller,
        submitBuyerReturn,
        sellerSubmitArticle,
        sellerMarkDeliverySent,
        adminUpdateSubmissionStatus,
        adminResolveOrderPayout,
        toastMessage,
      }}
    >
      {children}
    </FootoovineContext.Provider>
  )
}

export function useFootoovine() {
  const ctx = useContext(FootoovineContext)
  if (!ctx) {
    throw new Error('useFootoovine doit être utilisé à l’intérieur de FootoovineProvider')
  }
  return ctx
}
