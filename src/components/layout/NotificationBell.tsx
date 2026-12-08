'use client'

import { Bell, Check } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

import { useFootoovine } from '@/context/FootoovineContext'

export function NotificationBell() {
  const router = useRouter()
  const { user, notifications, unreadNotificationsCount, markAsRead } = useFootoovine()
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('mousedown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('mousedown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const handleOpenNotification = async (id: string, link?: string, read?: boolean) => {
    if (!read) await markAsRead(id)
    setOpen(false)
    if (link) router.push(link)
  }

  const handleMarkAllRead = async () => {
    const unread = notifications.filter((n) => !n.read)
    await Promise.all(unread.map((n) => markAsRead(n.id)))
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label="Notifications"
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E9E2F7] bg-white text-[#2E1065] transition hover:border-[#7C3AED] hover:text-[#6D28D9] cursor-pointer"
      >
        <Bell className="h-4 w-4" />
        {unreadNotificationsCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#EC4899] px-1 text-[10px] font-bold text-white tabular-nums">
            {unreadNotificationsCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Mes notifications"
          className="absolute right-0 z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-[24px] border border-[#E9E2F7] bg-white shadow-[0_18px_50px_-20px_rgba(46,16,101,0.28)] animate-ftv-enter sm:w-96"
        >
          <div className="flex items-center justify-between border-b border-[#E9E2F7] px-5 py-3.5">
            <h2 className="text-sm font-extrabold text-[#2E1065]">Notifications</h2>
            {unreadNotificationsCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#6D28D9] hover:text-[#7C3AED] cursor-pointer"
              >
                <Check className="h-3.5 w-3.5" />
                <span>Tout marquer lu</span>
              </button>
            )}
          </div>

          {!user ? (
            <div className="p-5 text-center">
              <p className="text-xs text-[#6B6880]">
                Connecte-toi pour voir tes notifications de commande et de validation.
              </p>
              <button
                type="button"
                onClick={() => {
                  setOpen(false)
                  router.push('/connexion')
                }}
                className="mt-3 inline-flex h-10 items-center justify-center rounded-full bg-[#7C3AED] px-5 text-xs font-bold text-white hover:bg-[#6D28D9] cursor-pointer"
              >
                Me connecter
              </button>
            </div>
          ) : notifications.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#6B6880]">
              Aucune notification pour le moment.
            </div>
          ) : (
            <ul className="max-h-80 divide-y divide-[#F1EFF6] overflow-y-auto">
              {notifications.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => handleOpenNotification(n.id, n.link, n.read)}
                    className={`flex w-full items-start gap-3 px-5 py-3.5 text-left transition hover:bg-[#FAF9FC] cursor-pointer ${
                      n.read ? 'bg-white' : 'bg-[#F3EEFF]/55'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                        n.read ? 'bg-[#CFCBDB]' : 'bg-[#EC4899]'
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs leading-relaxed font-medium text-[#2E1065]">
                        {n.message}
                      </p>
                      <p className="mt-1 text-[11px] text-[#6B6880]">
                        {new Date(n.createdAt).toLocaleDateString('fr-FR', {
                          day: 'numeric',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
