'use client'

import { Sparkles } from 'lucide-react'
import Image from 'next/image'
import { useState } from 'react'

import { setPepites } from '@/lib/actions/admin'
import { formatFcfa, type CatalogArticle } from '@/lib/prototype-data'

const MAX = 3

// The team picks the « Pépites du mois » shown on the /bienvenue intro, among published articles.
export function PepitesPicker({
  articles,
  chosen: initialChosen,
  busy,
  onRunAction,
}: {
  articles: CatalogArticle[]
  chosen: string[]
  busy: boolean
  onRunAction: (fn: () => Promise<{ ok: boolean; error?: string }>, okToast: string) => Promise<void>
}) {
  const [chosen, setChosen] = useState(initialChosen)
  const toggle = (id: string) =>
    setChosen((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < MAX ? [...prev, id] : prev))
  const changed = chosen.join() !== initialChosen.join()

  return (
    <section aria-labelledby="pepites" className="rounded-[24px] border border-[#DCD6E3] bg-white p-6">
      <div className="flex items-center gap-2">
        <Sparkles aria-hidden="true" className="h-5 w-5 text-[#4B4163]" />
        <h2 id="pepites" className="ftv-titre-2 text-[#1E1A24]">
          Pépites du mois
        </h2>
      </div>
      <p className="mt-1 text-xs text-[#6B6573]">
        Choisis jusqu’à {MAX} articles publiés : ils s’affichent sur la page « Pépites du mois », à l’ouverture du site.
        Sans choix, la page montre des photos d’exemple.
      </p>
      <p className="mt-3 text-sm font-bold text-[#1E1A24] tabular-nums" aria-live="polite">
        {chosen.length} / {MAX} choisie{chosen.length > 1 ? 's' : ''}
      </p>

      {articles.length === 0 ? (
        <p className="mt-4 text-sm text-[#6B6573]">Aucun article publié pour le moment.</p>
      ) : (
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {articles.map((a) => {
            const rank = chosen.indexOf(a.id)
            const full = rank < 0 && chosen.length >= MAX
            return (
              <li key={a.id}>
                <button
                  type="button"
                  onClick={() => toggle(a.id)}
                  disabled={full || busy}
                  aria-pressed={rank >= 0}
                  className={`relative w-full cursor-pointer overflow-hidden rounded-2xl border-2 text-left transition disabled:cursor-not-allowed disabled:opacity-50 ${
                    rank >= 0 ? 'border-[#4B4163]' : 'border-[#DCD6E3] hover:border-[#BDB3D6]'
                  }`}
                >
                  <span className="relative block aspect-square bg-[#EEEAF4]">
                    {a.image && <Image src={a.image} alt="" fill sizes="200px" className="object-cover" />}
                    {rank >= 0 && (
                      <span className="absolute top-2 left-2 flex h-7 w-7 items-center justify-center rounded-full bg-[#4B4163] text-xs font-bold text-white">
                        {rank + 1}
                      </span>
                    )}
                  </span>
                  <span className="block px-2.5 py-2">
                    <span className="block truncate text-xs font-bold text-[#1E1A24]">{a.title}</span>
                    <span className="block text-xs text-[#6B6573] tabular-nums">{formatFcfa(a.priceFcfa)}</span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}

      <button
        type="button"
        disabled={!changed || busy}
        onClick={() => onRunAction(() => setPepites(chosen), 'Pépites du mois enregistrées.')}
        className="press mt-5 inline-flex min-h-11 cursor-pointer items-center rounded-full bg-[#4B4163] px-5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
      >
        Enregistrer les pépites
      </button>
    </section>
  )
}
