'use client'

import { Bell, Check } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

import { PushToggle } from '@/components/ui/PushToggle'
import { useFootoovine } from '@/context/FootoovineContext'

// knob: the 44 px round white button of the lavender prototype's home header (count shown as a dot).
export function NotificationBell({ knob = false }: { knob?: boolean }) {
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
        aria-label={
          unreadNotificationsCount > 0
            ? `Notifications, ${unreadNotificationsCount} nouvelles`
            : 'Notifications'
        }
        className={
          knob
            ? 'press relative inline-flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#1E1A24] cursor-pointer'
            : 'relative inline-flex h-11 w-11 md:h-10 md:w-10 items-center justify-center rounded-full border border-[#DCD6E3] bg-white text-[#1E1A24] transition hover:border-[#4B4163] hover:text-[#4B4163] cursor-pointer'
        }
      >
        <Bell className={knob ? 'h-5 w-5' : 'h-4 w-4'} strokeWidth={knob ? 1.8 : 2} />
        {unreadNotificationsCount > 0 && (
          <span
            className={
              knob
                ? 'absolute top-2 right-[9px] h-[9px] w-[9px] rounded-full border-2 border-white bg-[#C2647F] text-[0px]'
                : 'absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#C2647F] px-1 text-[10px] font-bold text-white tabular-nums'
            }
          >
            {unreadNotificationsCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Mes notifications"
          className="fixed top-[72px] right-4 left-4 z-50 overflow-hidden rounded-[24px] border border-[#DCD6E3] bg-white shadow-[0_18px_50px_-20px_rgba(30,26,36,0.28)] animate-ftv-enter sm:absolute sm:top-auto sm:right-0 sm:left-auto sm:mt-2 sm:w-96"
        >
          <div className="flex items-center justify-between border-b border-[#DCD6E3] px-5 py-3.5">
            <h2 className="text-sm font-extrabold text-[#1E1A24]">Notifications</h2>
            {unreadNotificationsCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="inline-flex min-h-11 items-center gap-1 text-xs font-bold text-[#4B4163] hover:text-[#4B4163] cursor-pointer"
              >
                <Check className="h-3.5 w-3.5" />
                <span>Tout marquer lu</span>
              </button>
            )}
          </div>

          <PushToggle onlyWhenOff />

          {!user ? (
            <div className="p-5 text-center">
              <p className="text-xs text-[#6B6573]">
                Connecte-toi pour voir tes notifications de commande et de validation.
              </p>
              <button
                type="button"
                onClick={() => {
                  setOpen(false)
                  router.push('/connexion')
                }}
                className="mt-3 inline-flex h-11 items-center justify-center rounded-full bg-[#4B4163] px-5 text-xs font-bold text-white hover:bg-[#4B4163] cursor-pointer"
              >
                Me connecter
              </button>
            </div>
          ) : notifications.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#6B6573]">
              Aucune notification pour l’instant.
            </div>
          ) : (
            <ul className="max-h-80 divide-y divide-[#F4F1F6] overflow-y-auto">
              {notifications.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => handleOpenNotification(n.id, n.link, n.read)}
                    className={`flex w-full items-start gap-3 px-5 py-3.5 text-left transition hover:bg-[#F4F1F6] cursor-pointer ${
                      n.read ? 'bg-white' : 'bg-[#EEEAF4]/55'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                        n.read ? 'bg-[#CFCBDB]' : 'bg-[#C2647F]'
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs leading-relaxed font-medium text-[#1E1A24]">
                        {n.message}
                      </p>
                      <p className="mt-1 text-[11px] text-[#6B6573]">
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
