'use client'

import { usePathname, useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'

// Thin bar at the top while the next page loads: the current page stays visible, the tap gets instant feedback.
export function NavProgress() {
  const pathname = usePathname()
  const search = useSearchParams().toString()
  const [pendingFrom, setPendingFrom] = useState<string | null>(null)
  const here = `${pathname}?${search}`

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
        return
      const a = (e.target as Element).closest?.('a[href]') as HTMLAnchorElement | null
      if (!a || a.target === '_blank' || a.hasAttribute('download')) return
      const url = new URL(a.href, location.href)
      if (url.origin !== location.origin || url.pathname.startsWith('/api/')) return
      if (url.pathname === location.pathname && url.search === location.search) return
      setPendingFrom(`${location.pathname}?${location.search.slice(1)}`)
    }
    // Capture phase: next/link calls preventDefault() on the way up, before a bubbling listener would see the click.
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [])

  // shortcut: a navigation that never lands (error, cancelled) hides the bar after 10 s.
  useEffect(() => {
    if (!pendingFrom) return
    const t = setTimeout(() => setPendingFrom(null), 10_000)
    return () => clearTimeout(t)
  }, [pendingFrom])

  // Arrived (URL changed): the bar goes away.
  if (pendingFrom && pendingFrom !== here) setPendingFrom(null)

  if (!pendingFrom) return null
  return (
    <div
      role="progressbar"
      aria-label="Chargement de la page"
      className="fixed top-0 left-1/2 z-[70] h-[3px] w-full max-w-[430px] -translate-x-1/2 overflow-hidden"
    >
      <div className="nav-progress h-full rounded-r-full bg-[#C2647F]" />
    </div>
  )
}
