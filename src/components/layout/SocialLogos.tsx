'use client'

import { useId } from 'react'

interface SocialLogoProps {
  className?: string
}

export function SnapchatLogo({ className = 'h-7 w-7 shrink-0' }: SocialLogoProps) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
      <rect x="0.5" y="0.5" width="31" height="31" rx="8" fill="#FFFC00" stroke="#E5E200" />
      <path
        d="M16 6.2C19.6 6.2 21.8 8.7 21.6 12.6L21.5 14.5C22.1 14.3 22.9 14.3 23.3 14.7C23.7 15.1 23.4 15.7 22.7 16C22.1 16.2 21.6 16.4 21.7 17C22.4 18.8 24 20.4 25.5 21C26 21.2 26 21.8 25.4 22.1C24.4 22.5 23.2 22.7 22.6 23.1C22.3 23.3 22.3 23.9 22 24.2C21.5 24.6 20.5 24.1 19.4 24.2C18.1 24.3 17.3 25.6 16 25.6C14.7 25.6 13.9 24.3 12.6 24.2C11.5 24.1 10.5 24.6 10 24.2C9.7 23.9 9.7 23.3 9.4 23.1C8.8 22.7 7.6 22.5 6.6 22.1C6 21.8 6 21.2 6.5 21C8 20.4 9.6 18.8 10.3 17C10.4 16.4 9.9 16.2 9.3 16C8.6 15.7 8.3 15.1 8.7 14.7C9.1 14.3 9.9 14.3 10.5 14.5L10.4 12.6C10.2 8.7 12.4 6.2 16 6.2Z"
        fill="#FFFFFF"
        stroke="#111111"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function InstagramLogo({ className = 'h-7 w-7 shrink-0' }: SocialLogoProps) {
  const gradId = useId()

  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id={gradId} x1="2" y1="30" x2="30" y2="2" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEDA75" />
          <stop offset="25%" stopColor="#FA7E1E" />
          <stop offset="50%" stopColor="#D62976" />
          <stop offset="75%" stopColor="#962FBF" />
          <stop offset="100%" stopColor="#4F5BD5" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="8" fill={`url(#${gradId})`} />
      <rect x="6.5" y="6.5" width="19" height="19" rx="5.5" stroke="#FFFFFF" strokeWidth="2.1" />
      <circle cx="16" cy="16" r="4.6" stroke="#FFFFFF" strokeWidth="2.1" />
      <circle cx="21.4" cy="10.6" r="1.3" fill="#FFFFFF" />
    </svg>
  )
}

const TIKTOK_NOTE_PATH =
  'M17.5 7.5H20.2C20.5 9.7 22 11.3 24.2 11.5V14.2C22.5 14.2 21.1 13.6 20.2 12.7V19C20.2 22.2 17.6 24.7 14.4 24.7C11.2 24.7 8.6 22.1 8.6 18.9C8.6 15.7 11.2 13.1 14.4 13.1C14.8 13.1 15.2 13.2 15.6 13.3V16.1C15.2 15.9 14.8 15.8 14.4 15.8C12.7 15.8 11.3 17.2 11.3 18.9C11.3 20.6 12.7 22 14.4 22C16.1 22 17.5 20.7 17.5 19V7.5Z'

export function TikTokLogo({ className = 'h-7 w-7 shrink-0' }: SocialLogoProps) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
      <rect width="32" height="32" rx="8" fill="#111111" />
      <path d={TIKTOK_NOTE_PATH} transform="translate(-0.9 -0.7)" fill="#25F4EE" />
      <path d={TIKTOK_NOTE_PATH} transform="translate(0.9 0.7)" fill="#FE2C55" />
      <path d={TIKTOK_NOTE_PATH} fill="#FFFFFF" />
    </svg>
  )
}

export function FacebookLogo({ className = 'h-7 w-7 shrink-0' }: SocialLogoProps) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
      <rect width="32" height="32" rx="8" fill="#1877F2" />
      <path
        d="M18 26V17.5h2.8l.4-3.3H18v-2.1c0-1 .3-1.6 1.7-1.6h1.7V7.6c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.4H12v3.3h2.7V26H18Z"
        fill="#FFFFFF"
      />
    </svg>
  )
}

export function WhatsAppLogo({ className = 'h-7 w-7 shrink-0' }: SocialLogoProps) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
      <rect width="32" height="32" rx="8" fill="#25D366" />
      <path
        d="M16 7a9 9 0 0 0-7.8 13.5L7 25l4.6-1.2A9 9 0 1 0 16 7Z"
        fill="#FFFFFF"
      />
      <path
        d="M12.6 11.8c.2-.4.4-.4.7-.4h.5c.2 0 .4 0 .5.4l.7 1.7c.1.2 0 .4-.1.6l-.5.6c-.1.1-.2.3 0 .5.5.9 1.5 1.9 2.6 2.4.2.1.4.1.5 0l.6-.8c.2-.2.4-.2.6-.1l1.6.8c.2.1.4.2.4.4 0 .3 0 1.1-.6 1.6-.5.5-1.5.8-2.6.4-1.9-.6-3.5-1.9-4.6-3.6-.8-1.2-1-2.6-.3-3.5Z"
        fill="#25D366"
      />
    </svg>
  )
}
