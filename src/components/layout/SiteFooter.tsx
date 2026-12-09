'use client'

import { Mail } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

import {
  InstagramLogo,
  SnapchatLogo,
  TikTokLogo,
  WhatsAppLogo,
} from '@/components/layout/SocialLogos'

const SOCIALS = [
  {
    name: 'Snapchat',
    href: 'https://www.snapchat.com/add/footoovine.bj',
    external: true,
    Logo: SnapchatLogo,
  },
  {
    name: 'Instagram',
    href: 'https://www.instagram.com/footoovine.bj/',
    external: true,
    Logo: InstagramLogo,
  },
  {
    name: 'WhatsApp',
    href: '/contact',
    external: false,
    Logo: WhatsAppLogo,
  },
  {
    name: 'TikTok',
    href: 'https://www.tiktok.com/@footoovine.bj',
    external: true,
    Logo: TikTokLogo,
  },
]

const NAV = [
  { href: '/', label: 'Accueil' },
  { href: '/catalogue', label: 'Catalogue' },
  { href: '/compte/vendeur', label: 'Espace vendeur' },
  { href: '/compte/acheteur', label: 'Espace acheteur' },
  { href: '/comment-ca-marche', label: 'Comment ça marche' },
  { href: '/politique-de-vente', label: 'Politique de vente' },
  { href: '/contact', label: 'Contact & réseaux' },
]

// Organic multi-drop edge in a 100×100 viewBox: `progress` 0 = gone, 1 = screen covered; `viscosity` stretches the drops.
function dripPath(progress: number, viscosity: number, offset = 0) {
  const c = (v: number, max: number) => Math.min(max, Math.max(0, v)).toFixed(2)
  const base = Math.min(115, Math.max(0, progress * 104 + offset))
  const [d1, v1, d2, v2, d3] = [
    c(base + viscosity * 1.35, 125),
    c(base + viscosity * 0.35, 120),
    c(base + viscosity * 1.65, 128),
    c(base + viscosity * 0.45, 120),
    c(base + viscosity * 1.25, 125),
  ]
  const b = base.toFixed(2)
  return `M0 0L100 0L100 ${b}C92 ${b},86 ${d3},78 ${d3}C70 ${d3},66 ${v2},60 ${v2}C54 ${v2},50 ${d2},44 ${d2}C38 ${d2},33 ${v1},27 ${v1}C21 ${v1},16 ${d1},10 ${d1}C5 ${d1},2 ${b},0 ${b}Z`
}

// "Navigation" pours a plum liquid down the phone column, then the links cascade in (Gemini "dégouline" prototype).
export function SiteFooter() {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()
  const main = useRef<SVGPathElement>(null)
  const shine = useRef<SVGPathElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const closeBtn = useRef<HTMLButtonElement>(null)
  const progress = useRef(0)

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const from = progress.current
    const to = open ? 1 : 0
    // Nothing to pour on first render (already closed): no drops flashing at the top.
    const duration = reduce || from === to ? 0 : open ? 760 : 540
    const start = performance.now()
    let frame = 0
    const step = (now: number) => {
      const t = duration ? Math.min((now - start) / duration, 1) : 1
      const eased = open ? 1 - Math.pow(1 - t, 3.2) : t * t * (3 - 2 * t)
      progress.current = from + (to - from) * eased
      const visc = t < 1 ? Math.sin(t * Math.PI) * (open ? 26 : 16) : 0
      main.current?.setAttribute('d', dripPath(progress.current, visc))
      shine.current?.setAttribute(
        'd',
        dripPath(progress.current, visc * 1.18, t < 1 ? (open ? 2.2 : 1.2) : 0),
      )
      if (t < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    if (!open) return () => cancelAnimationFrame(frame)

    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeBtn.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        trigger.current?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      cancelAnimationFrame(frame)
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <footer className="mt-12 rounded-t-[32px] bg-white px-5 pt-5 pb-28">
      <nav
        id="drip-menu"
        aria-label="Menu principal"
        inert={!open}
        className={`fixed inset-y-0 left-1/2 z-[60] flex w-full max-w-[430px] -translate-x-1/2 flex-col font-[family-name:var(--font-poppins)] overflow-y-auto px-7 pt-6 pb-10 ${open ? '' : 'pointer-events-none'}`}
      >
        <svg
          className="absolute inset-0 -z-10 h-full w-full"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path ref={shine} d="M0 0Z" fill="#BDB3D6" fillOpacity="0.35" />
          <path ref={main} d="M0 0Z" fill="#4B4163" />
        </svg>

        <button
          ref={closeBtn}
          type="button"
          onClick={() => {
            setOpen(false)
            trigger.current?.focus()
          }}
          className={`press inline-flex items-center gap-2 self-start rounded-full bg-[#FAF8F6] py-2.5 pr-4 pl-3 text-sm font-bold text-[#4B4163] transition-opacity duration-300 ${open ? 'opacity-100 delay-150' : 'opacity-0'}`}
        >
          <svg
            aria-hidden="true"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M19 12H5M11 6l-6 6 6 6" />
          </svg>
          Retour
        </button>

        <div className="my-auto">
          <p
            className={`drip-item mb-4 text-xs font-semibold tracking-widest text-[#FAF8F6]/60 uppercase ${open ? 'is-open' : ''}`}
          >
            Où veux-tu aller ?
          </p>
          <ul className="group/list flex flex-col gap-1.5">
            {NAV.map((l, i) => (
              <li
                key={l.href}
                style={{ transitionDelay: open ? `${160 + i * 52}ms` : '0ms' }}
                className={`drip-item ${open ? 'is-open' : ''} ${i === 4 ? 'mt-2 border-t border-[#FAF8F6]/15 pt-3' : ''}`}
              >
                <Link
                  href={l.href}
                  onClick={() => setOpen(false)}
                  aria-current={pathname === l.href ? 'page' : undefined}
                  className={`group/link inline-flex items-center gap-3.5 py-1 tracking-tight text-[#FAF8F6] transition duration-300 group-hover/list:text-[#FAF8F6]/45 hover:translate-x-4 hover:!text-[#F2C4D2] focus-visible:translate-x-4 focus-visible:!text-[#F2C4D2] ${i < 4 ? 'text-[28px] font-semibold' : 'text-xl font-medium'}`}
                >
                  <span
                    aria-hidden="true"
                    className={`h-[11px] w-[11px] shrink-0 -rotate-45 rounded-[50%_50%_50%_0] bg-[#F2C4D2] transition-transform duration-300 ease-[cubic-bezier(.34,1.56,.64,1)] group-hover/link:scale-100 group-focus-visible/link:scale-100 ${pathname === l.href ? 'scale-[.85]' : 'scale-0'}`}
                  />
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </nav>

      <div>
        <ul className="mt-6 flex items-center gap-2.5">
          {SOCIALS.map(({ name, href, external, Logo }) => {
            const cls =
              'flex h-11 w-11 items-center justify-center rounded-full border border-[#DCD6E3] bg-[#F4F1F6] transition hover:-translate-y-0.5 hover:border-[#4B4163]'
            return (
              <li key={name}>
                {external ? (
                  <a href={href} target="_blank" rel="noreferrer" aria-label={name} className={cls}>
                    <Logo className="h-6 w-6" />
                  </a>
                ) : (
                  <Link href={href} aria-label={name} className={cls}>
                    <Logo className="h-6 w-6" />
                  </Link>
                )}
              </li>
            )
          })}
        </ul>
        <p className="mt-2 text-sm font-bold text-[#1E1A24]">footoovine.bj</p>
        <p className="mt-3 flex items-center gap-2 text-sm text-[#6B6573]">
          <Mail className="h-4 w-4 shrink-0 text-[#4B4163]" />
          <a href="mailto:contact@footoovine.bj" className="transition hover:text-[#4B4163]">
            contact@footoovine.bj
          </a>
        </p>

        <div className="mt-6 flex items-center justify-between gap-3 border-t border-[#DCD6E3] pt-4 text-xs text-[#6B6573]">
          <p>© {new Date().getFullYear()} footoovine.bj</p>
          <Link href="/admin" className="font-semibold text-[#4B4163] hover:underline">
            Espace équipe
          </Link>
        </div>
      </div>
      <button
        ref={trigger}
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={open}
        aria-controls="drip-menu"
        aria-label="Explorer le site"
        className="explore-bar group/bar relative mt-6 flex w-full cursor-pointer items-center gap-3 overflow-hidden rounded-2xl bg-linear-120 from-[#2A2433] to-[#1E1A24] py-2 pr-4 pl-2 text-left shadow-[inset_0_1px_0_rgba(250,248,246,0.08),0_10px_24px_-14px_rgba(30,26,36,0.7)]"
      >
        {/* Rose stripe: the brand accent, inset so the rounded corner stays clean. */}
        <span
          aria-hidden="true"
          className="absolute inset-y-2.5 left-0 w-[3px] rounded-r-full bg-[#D98FA6]"
        />
        <span className="ml-1.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FAF8F6]/[0.08] text-[#F2C4D2] ring-1 ring-[#FAF8F6]/10 transition-transform duration-200 ease-[cubic-bezier(.23,1,.32,1)] group-hover/bar:rotate-45">
          <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
            <rect x="3" y="3" width="7.5" height="7.5" rx="2" />
            <rect x="13.5" y="3" width="7.5" height="7.5" rx="2" />
            <rect x="3" y="13.5" width="7.5" height="7.5" rx="2" />
            <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2" />
          </svg>
        </span>
        <span className="flex-1 font-[family-name:var(--font-logo)] text-[18px] leading-none text-[#FAF8F6]">
          Explorer le site
        </span>
        <span className="flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.14em] text-[#FAF8F6]/50 uppercase">
          Aller à
          <svg
            aria-hidden="true"
            width="13"
            height="13"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="transition-transform duration-200 ease-[cubic-bezier(.23,1,.32,1)] group-hover/bar:translate-x-0.5"
          >
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </span>
      </button>
    </footer>
  )
}
