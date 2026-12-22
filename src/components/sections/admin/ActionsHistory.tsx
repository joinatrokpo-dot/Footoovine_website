import Link from 'next/link'

import type { AdminActionRow } from '@/lib/data/admin'

// « Historique » tab: who in the team did what, newest first.
export function ActionsHistory({ actions }: { actions: AdminActionRow[] }) {
  return (
    <section aria-labelledby="historique-titre" className="rounded-[24px] border border-[#DCD6E3] bg-white p-6">
      <h2 id="historique-titre" className="text-lg font-semibold text-[#1E1A24]">
        Historique de l’équipe
      </h2>
      <p className="mt-1 text-[13px] text-[#6B6573]">Les 200 dernières actions, de la plus récente à la plus ancienne.</p>
      {actions.length === 0 ? (
        <p className="mt-4 rounded-[18px] bg-[#F4F1F6] px-4 py-5 text-center text-sm text-[#6B6573]">
          Aucune action pour le moment.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-[#F4F1F6]">
          {actions.map((a) => (
            <li key={a.id} className="py-3 text-sm text-[#4F4957]">
              <p>
                <span className="font-semibold text-[#1E1A24]">{a.by}</span> ·{' '}
                {a.link ? (
                  <Link href={a.link} className="text-[#4B4163] underline">
                    {a.action}
                  </Link>
                ) : (
                  a.action
                )}
              </p>
              <p className="mt-0.5 text-xs text-[#6B6573] tabular-nums">
                {new Date(a.at).toLocaleString('fr-FR', { timeZone: 'Africa/Porto-Novo', dateStyle: 'long', timeStyle: 'short' })}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
