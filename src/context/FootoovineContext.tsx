'use client'

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react'

import type { AdminPermission } from '@/access/isAdmin'
import { markNotificationRead } from '@/lib/actions/notifications'
import type { BellNotification } from '@/lib/data/notifications'
import type { CatalogArticle } from '@/lib/prototype-data'

export interface SessionUserSummary {
  id: string
  email: string
  firstName?: string
  lastName?: string
  phone?: string
  city?: string
  sellerLabel?: string
  isAdmin: boolean
  adminPermissions: AdminPermission[]
}

interface FootoovineContextValue {
  user: SessionUserSummary | null
  commissionRate: number
  deliveryFeeFcfa: number
  notifications: BellNotification[]
  unreadNotificationsCount: number
  markAsRead: (id: string) => Promise<void>
  favorites: string[]
  toggleFavorite: (articleId: string) => void
  cartItems: CatalogArticle[]
  cartOpen: boolean
  setCartOpen: (open: boolean) => void
  addToCart: (article: CatalogArticle) => void
  removeFromCart: (articleId: string) => void
  clearCart: () => void
  selectedArticle: CatalogArticle | null
  setSelectedArticle: (article: CatalogArticle | null) => void
  toastMessage: string | null
  showToast: (msg: string) => void
}

const CART_STORAGE_KEY = 'footoovine_cart_v1'
const FAVORITES_STORAGE_KEY = 'footoovine_favorites_v1'
const EMPTY_ARRAY_JSON = '[]'

const FootoovineContext = createContext<FootoovineContextValue | null>(null)

function useStoredJsonArray<T>(key: string): [T[], (next: (prev: T[]) => T[]) => void] {
  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      const handler = (e: Event) => {
        if (e instanceof StorageEvent && e.key && e.key !== key) return
        onStoreChange()
      }
      window.addEventListener('storage', handler)
      window.addEventListener(`ftv-storage-${key}`, handler)
      return () => {
        window.removeEventListener('storage', handler)
        window.removeEventListener(`ftv-storage-${key}`, handler)
      }
    },
    [key],
  )

  const raw = useSyncExternalStore(
    subscribe,
    () => window.localStorage.getItem(key) ?? EMPTY_ARRAY_JSON,
    () => EMPTY_ARRAY_JSON,
  )

  const items = useMemo<T[]>(() => {
    try {
      const parsed = JSON.parse(raw)
      return Array.isArray(parsed) ? parsed : []
    } catch {
      return []
    }
  }, [raw])

  const setItems = useCallback(
    (updater: (prev: T[]) => T[]) => {
      let current: T[] = []
      try {
        const parsed = JSON.parse(window.localStorage.getItem(key) ?? EMPTY_ARRAY_JSON)
        if (Array.isArray(parsed)) current = parsed
      } catch {
        current = []
      }
      const next = updater(current)
      try {
        window.localStorage.setItem(key, JSON.stringify(next))
      } catch {
        // Ignore storage quota errors.
      }
      window.dispatchEvent(new Event(`ftv-storage-${key}`))
    },
    [key],
  )

  return [items, setItems]
}

export function FootoovineProvider({
  children,
  initialUser,
  initialCommissionRate,
  initialDeliveryFeeFcfa,
  initialNotifications,
}: {
  children: ReactNode
  initialUser: SessionUserSummary | null
  initialCommissionRate: number
  initialDeliveryFeeFcfa: number
  initialNotifications: BellNotification[]
}) {
  const [readIds, setReadIds] = useState<string[]>([])
  const [favorites, setFavorites] = useStoredJsonArray<string>(FAVORITES_STORAGE_KEY)
  const [cartItems, setCartItems] = useStoredJsonArray<CatalogArticle>(CART_STORAGE_KEY)
  const [selectedArticle, setSelectedArticle] = useState<CatalogArticle | null>(null)
  const [cartOpen, setCartOpen] = useState(false)
  const [toastMessage, setToastMessage] = useState<string | null>(null)

  const notifications = useMemo(
    () => initialNotifications.map((n) => (readIds.includes(n.id) ? { ...n, read: true } : n)),
    [initialNotifications, readIds],
  )

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg)
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr))
    }, 3500)
  }, [])

  const toggleFavorite = useCallback(
    (articleId: string) => {
      setFavorites((prev) =>
        prev.includes(articleId) ? prev.filter((id) => id !== articleId) : [...prev, articleId],
      )
    },
    [setFavorites],
  )

  const addToCart = useCallback(
    (article: CatalogArticle) => {
      let alreadyPresent = false
      setCartItems((prev) => {
        if (prev.some((i) => i.id === article.id)) {
          alreadyPresent = true
          return prev
        }
        return [...prev, article]
      })
      if (alreadyPresent) {
        showToast('Déjà dans ton panier.')
      } else {
        showToast(`« ${article.title} » ajouté au panier.`)
      }
    },
    [setCartItems, showToast],
  )

  const removeFromCart = useCallback(
    (articleId: string) => {
      setCartItems((prev) => prev.filter((item) => item.id !== articleId))
    },
    [setCartItems],
  )

  const clearCart = useCallback(() => {
    setCartItems(() => [])
  }, [setCartItems])

  const markAsRead = useCallback(async (id: string) => {
    setReadIds((prev) => (prev.includes(id) ? prev : [...prev, id]))
    await markNotificationRead(id)
  }, [])

  const unreadNotificationsCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications],
  )

  return (
    <FootoovineContext.Provider
      value={{
        user: initialUser,
        commissionRate: initialCommissionRate,
        deliveryFeeFcfa: initialDeliveryFeeFcfa,
        notifications,
        unreadNotificationsCount,
        markAsRead,
        favorites,
        toggleFavorite,
        cartItems,
        cartOpen,
        setCartOpen,
        addToCart,
        removeFromCart,
        clearCart,
        selectedArticle,
        setSelectedArticle,
        toastMessage,
        showToast,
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
