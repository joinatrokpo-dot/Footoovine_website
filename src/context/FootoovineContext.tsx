'use client'

import { usePathname, useRouter } from 'next/navigation'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react'

import type { AdminPermission } from '@/access/isAdmin'
import { toggleFavorite as toggleFavoriteAction } from '@/lib/actions/favorites'
import { markNotificationRead } from '@/lib/actions/notifications'
import type { BellNotification } from '@/lib/data/notifications'
import type { CatalogArticle } from '@/lib/prototype-data'
import { claimPush } from '@/lib/pushClient'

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
  notifications: BellNotification[]
  unreadNotificationsCount: number
  markAsRead: (id: string) => Promise<void>
  favorites: string[]
  toggleFavorite: (articleId: string) => void
  cartItems: CatalogArticle[]
  cartPulseKey: number
  cartOpen: boolean
  setCartOpen: (open: boolean) => void
  addToCart: (article: CatalogArticle) => boolean
  removeFromCart: (articleId: string) => void
  clearCart: () => void
  selectedArticle: CatalogArticle | null
  setSelectedArticle: (article: CatalogArticle | null) => void
  vapidPublicKey: string
  toastMessage: string | null
  showToast: (msg: string) => void
}

const CART_STORAGE_KEY = 'footoovine_cart_v1'
const EMPTY_ARRAY_JSON = '[]'
const LOGIN_FOR_FAVORITE = 'Connecte-toi pour ajouter un coup de cœur.'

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
  initialNotifications,
  initialFavorites,
  vapidPublicKey,
}: {
  children: ReactNode
  initialUser: SessionUserSummary | null
  initialCommissionRate: number
  initialNotifications: BellNotification[]
  initialFavorites: string[]
  vapidPublicKey: string
}) {
  const router = useRouter()
  const pathname = usePathname()
  const [readIds, setReadIds] = useState<string[]>([])
  const userId = initialUser?.id
  const [favorites, setFavorites] = useState(initialFavorites)
  // The server list wins each time the layout is rendered again (sign in, sign out, refresh).
  const [serverFavorites, setServerFavorites] = useState(initialFavorites)
  if (serverFavorites !== initialFavorites) {
    setServerFavorites(initialFavorites)
    setFavorites(initialFavorites)
  }
  // One cart per account; signed out, nothing is ever written, so it stays empty.
  const [cartItems, setCartItems] = useStoredJsonArray<CatalogArticle>(`${CART_STORAGE_KEY}:${userId ?? 'anon'}`)
  const [selectedArticle, setSelectedArticle] = useState<CatalogArticle | null>(null)
  const [cartOpen, setCartOpen] = useState(false)
  const [cartPulseKey, setCartPulseKey] = useState(0)
  const [toastMessage, setToastMessage] = useState<string | null>(null)

  useEffect(() => {
    if (userId) claimPush(userId).catch((err) => console.error('Notifications de cet appareil', err))
  }, [userId])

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

  // Sends the visitor to the login page, then back to where they were.
  const requireLogin = useCallback(
    (message: string) => {
      setSelectedArticle(null)
      setCartOpen(false)
      showToast(message)
      router.push(`/connexion?next=${encodeURIComponent(`${pathname}${window.location.search}`)}`)
    },
    [pathname, router, showToast],
  )

  const toggleFavorite = useCallback(
    async (articleId: string) => {
      if (!userId) return requireLogin(LOGIN_FOR_FAVORITE)
      const set = (favorite: boolean) =>
        setFavorites((prev) => [...prev.filter((id) => id !== articleId), ...(favorite ? [articleId] : [])])
      const before = favorites.includes(articleId)
      set(!before)
      try {
        const res = await toggleFavoriteAction(articleId)
        if (res.ok) return set(res.favorite)
        set(before)
        if (res.needsLogin) requireLogin(res.error)
        else showToast(res.error)
      } catch {
        set(before)
        showToast('Coup de cœur non enregistré. Vérifie ta connexion internet.')
      }
    },
    [favorites, requireLogin, showToast, userId],
  )

  const addToCart = useCallback(
    (article: CatalogArticle) => {
      if (!initialUser) {
        requireLogin('Connecte-toi pour ajouter un article au panier.')
        return false
      }
      if (initialUser.isAdmin) {
        showToast('Les comptes de l’équipe ne passent pas de commande.')
        return false
      }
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
        setCartPulseKey((k) => k + 1)
        showToast(`« ${article.title} » ajouté au panier.`)
      }
      return true
    },
    [initialUser, requireLogin, setCartItems, showToast],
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
        notifications,
        unreadNotificationsCount,
        markAsRead,
        favorites,
        toggleFavorite,
        cartItems,
        cartPulseKey,
        cartOpen,
        setCartOpen,
        addToCart,
        removeFromCart,
        clearCart,
        selectedArticle,
        setSelectedArticle,
        vapidPublicKey,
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
