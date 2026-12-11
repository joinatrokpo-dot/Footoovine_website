'use client'

import Link from 'next/link'
import { useEffect } from 'react'

export default function FrontendError({
  error,
  reset,
  retry,
}: {
  error: unknown
  reset: () => void
  retry?: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <section className="mx-auto max-w-lg px-4 py-12 sm:py-16">
      <div className="relative overflow-hidden rounded-[32px] border border-[#DCD6E3] bg-white p-7 text-center shadow-[0_12px_32px_-16px_rgba(30,26,36,0.14)] sm:p-10 animate-ftv-enter">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-14 -left-14 h-44 w-44 rounded-full bg-[#EEEAF4]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-6 -bottom-10 h-28 w-28 rounded-full bg-[#F7E6EC]"
        />

        <div className="relative z-10">
          <span className="inline-flex rounded-full bg-[#F7E6EC] px-3.5 py-1 text-xs font-bold tracking-wider text-[#9A4864] uppercase">
            Incident temporaire
          </span>
          <h1 className="mt-4 ftv-titre-1 text-[#1E1A24]">
            Oups, quelque chose s’est mal passé.
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#6B6573]">
            Tu peux réessayer tout de suite ou revenir à l’accueil Footoovine.
          </p>

          <div className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={() => (retry ?? reset)()}
              className="press inline-flex h-12 cursor-pointer items-center justify-center rounded-full bg-[#4B4163] px-6 text-sm font-bold text-white"
            >
              Réessayer
            </button>
            <Link
              href="/"
              className="press inline-flex h-12 items-center justify-center rounded-full border border-[#4B4163] bg-white px-6 text-sm font-bold text-[#4B4163]"
            >
              Retour à l’accueil
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
