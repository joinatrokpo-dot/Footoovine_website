'use client'

import Script from 'next/script'
import { useEffect, useRef } from 'react'

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement | string,
        params?: {
          sitekey: string
          language?: string
          theme?: 'light' | 'dark' | 'auto'
          size?: 'normal' | 'flexible' | 'compact'
        },
      ) => string | undefined
      reset: (widgetId?: string) => void
      remove: (widgetId: string) => void
    }
  }
}

export function Turnstile({ siteKey }: { siteKey?: string }) {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!siteKey) return
    const el = containerRef.current
    if (!el || !window.turnstile || el.childElementCount > 0) return

    const widgetId = window.turnstile.render(el, {
      sitekey: siteKey,
      language: 'fr',
      theme: 'light',
      size: 'flexible',
    })

    return () => {
      if (widgetId) {
        window.turnstile?.remove(widgetId)
      }
    }
  }, [siteKey])

  if (!siteKey) return null

  return (
    <>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js"
        strategy="afterInteractive"
        async
      />
      <div
        ref={containerRef}
        className="cf-turnstile"
        data-sitekey={siteKey}
        data-language="fr"
        data-theme="light"
        data-size="flexible"
      />
    </>
  )
}
