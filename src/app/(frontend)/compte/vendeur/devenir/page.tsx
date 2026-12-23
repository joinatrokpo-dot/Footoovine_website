import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'

import { SellerOnboarding } from '@/components/sections/seller/SellerOnboarding'
import { getSession } from '@/lib/payload'
import { AGREEMENT_VERSION, agreementText, getMyContractsAs, sellerSteps } from '@/lib/sellerAgreement'
import { getSettings } from '@/lib/settings'
import { latestAdultBirthDate } from '@/lib/birthDate'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Devenir vendeur — Footoovine',
  description: 'Tes informations, ta photo d’identité et ton engagement vendeur, avant ta première pièce.',
}

export default async function DevenirVendeurPage() {
  const { payload, user } = await getSession()
  if (!user) redirect('/connexion?next=/compte/vendeur/devenir')
  const [{ commissionRate }, [contract]] = await Promise.all([getSettings(payload), getMyContractsAs(payload, user)])
  const steps = sellerSteps(user)

  return (
    <div className="mx-auto max-w-xl px-6 pt-6 pb-8">
      <Link href="/compte/vendeur" className="inline-flex min-h-11 items-center text-sm text-[#6B6573]">
        ← Espace vendeur
      </Link>
      <h1 className="mt-2 text-[28px] leading-[34px]">Devenir vendeur</h1>
      <p className="mt-1.5 text-sm leading-5 text-[#6B6573]">
        Trois étapes, une seule fois, avant ta première pièce.
      </p>
      <div className="mt-5">
        <SellerOnboarding
          profile={{
            firstName: user.firstName ?? '',
            lastName: user.lastName ?? '',
            birthDate: user.birthDate ?? '',
            phone: user.phone ?? '',
            address: user.address ?? '',
          }}
          identityStatus={user.identityStatus ?? null}
          maxBirthDate={latestAdultBirthDate()}
          steps={steps}
          agreement={{ ...agreementText(commissionRate), version: (steps.agreement && user.sellerAgreement?.version) || AGREEMENT_VERSION }}
          contractUrl={contract?.url}
        />
      </div>
      {steps.ready && (
        <Link
          href="/compte/vendeur/proposer"
          className="press mt-5 flex h-[52px] items-center justify-center rounded-full bg-[#4B4163] text-[15px] font-medium text-white hover:text-white"
        >
          Proposer ma première pièce
        </Link>
      )}
    </div>
  )
}
