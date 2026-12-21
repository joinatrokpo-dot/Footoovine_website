import type { SellerContract } from '@/lib/sellerAgreement'

const IDENTITY_LABEL: Record<string, string> = {
  'à fournir': 'Pièce à fournir',
  'à vérifier': 'Pièce à vérifier',
  vérifiée: 'Pièce vérifiée',
  refusée: 'Pièce refusée',
}

// « Contrats » tab: each seller who signed the commitment, with her information and ID photo.
export function ContractsList({ contracts }: { contracts: SellerContract[] }) {
  return (
    <section aria-labelledby="contrats-titre" className="rounded-[24px] border border-[#DCD6E3] bg-white p-6">
      <h2 id="contrats-titre" className="text-lg font-semibold text-[#1E1A24]">
        Contrats vendeurs
      </h2>
      <p className="mt-1 text-[13px] text-[#6B6573]">
        Chaque signature est gardée, de la plus récente à la plus ancienne. {contracts.length} signature
        {contracts.length > 1 ? 's' : ''}.
      </p>
      {contracts.length === 0 ? (
        <p className="mt-4 rounded-[18px] bg-[#F4F1F6] px-4 py-5 text-center text-sm text-[#6B6573]">
          Aucun engagement signé pour le moment.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-[#F4F1F6]">
          {contracts.map((c) => (
            <li key={c.id} className="flex flex-wrap items-start justify-between gap-3 py-4">
              <div className="min-w-0 text-sm text-[#4F4957]">
                <p className="font-semibold text-[#1E1A24]">{c.name}</p>
                <p>{c.email}</p>
                <p>{c.phone}</p>
                <p>{c.address}</p>
                <p className="mt-1 text-xs text-[#6B6573]">
                  Signé « {c.signedName} » le{' '}
                  {new Date(c.signedAt).toLocaleString('fr-FR', { timeZone: 'Africa/Porto-Novo', dateStyle: 'long', timeStyle: 'short' })} · version{' '}
                  {c.version}
                  {!c.current && <span className="ml-1 font-medium text-[#B45309]">(ancienne version)</span>}
                </p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-2 text-xs">
                <span className="rounded-full bg-[#F4F1F6] px-3 py-1 text-[#4B4163]">
                  {IDENTITY_LABEL[c.identityStatus] ?? c.identityStatus}
                </span>
                {c.pdfUrl && (
                  <a
                    href={c.pdfUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-11 items-center text-[13px] font-medium text-[#4B4163] underline"
                  >
                    Contrat signé (PDF)
                  </a>
                )}
                {c.documentUrl && (
                  <a
                    href={c.documentUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-11 items-center text-[13px] text-[#4B4163] underline"
                  >
                    Voir la pièce d’identité
                  </a>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
