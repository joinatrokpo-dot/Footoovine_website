import { CheckCircle2, Coins, FileSignature, IdCard, Search, ShieldCheck, ShoppingBag, Store, Truck, Upload, UserCheck } from 'lucide-react'
import Link from 'next/link'

import { calculateCommissionSplit, formatFcfa } from '@/lib/prototype-data'

interface HowItWorksContentProps {
  commissionRate: number
}

export function HowItWorksContent({ commissionRate }: HowItWorksContentProps) {
  const split = calculateCommissionSplit(5000, commissionRate)

  const buyerSteps = [
    {
      Icon: Search,
      title: '1. Chine des pièces vérifiées',
      desc: 'Explore le catalogue filtrable par catégorie, état (Neuf ou Seconde vie), taille et budget en FCFA.',
    },
    {
      Icon: ShoppingBag,
      title: '2. Commande en quelques clics',
      desc: 'Ajoute au panier, indique ton adresse et valide ta commande.',
    },
    {
      Icon: Truck,
      title: '3. Réception sans code OTP',
      desc: 'La livraison est coordonnée par Footoovine : un proche peut réceptionner le colis à ta place.',
    },
    {
      Icon: ShieldCheck,
      title: '4. Confirmation ou réclamation (48 h)',
      desc: '6 h après l’envoi, confirme si tout est conforme ou signale un souci avec photos sous 48 h.',
    },
  ]

  const sellerOnboardingSteps = [
    {
      Icon: UserCheck,
      title: 'Tes informations',
      desc: 'Renseigne ton prénom, ton nom, ton numéro et ton adresse.',
    },
    {
      Icon: IdCard,
      title: 'Ta pièce d’identité',
      desc: 'Envoie une photo nette ou un PDF (CNI, passeport ou permis). Elle reste privée : seule l’équipe Footoovine la voit.',
    },
    {
      Icon: FileSignature,
      title: 'L’engagement vendeur',
      desc: 'Lis et signe l’engagement directement sur le site. Tu reçois une copie par e-mail.',
    },
  ]

  const sellerSteps = [
    {
      Icon: Upload,
      title: '1. Prépare et propose tes articles',
      desc: 'Lave, repasse et plie tes pièces, puis ajoute jusqu’à 8 photos réelles non retouchées.',
    },
    {
      Icon: CheckCircle2,
      title: '2. Double validation Footoovine',
      desc: 'L’équipe contrôle ton article une première fois, puis tu valides l’annonce finale avant mise en ligne.',
    },
    {
      Icon: Store,
      title: '3. Remets le colis au livreur',
      desc: 'Dès qu’un acheteur commande, confie le colis au coursier et clique sur « Livraison envoyée ».',
    },
    {
      Icon: Coins,
      title: `4. Encaisse ${split.sellerRatePercent} % sur Mobile Money`,
      desc: `Ex. sur 5 000 FCFA, tu reçois ${formatFcfa(split.sellerShareFcfa)} dès confirmation acheteur ou automatiquement après 48 h.`,
    },
  ]

  return (
    <div className="space-y-10">
      <section className="relative overflow-hidden rounded-[32px] border border-[#DCD6E3] bg-white p-7 shadow-[0_12px_32px_-16px_rgba(30,26,36,0.14)] sm:p-10 animate-ftv-enter">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -right-16 h-52 w-52 rounded-full bg-[#EEEAF4]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-14 bottom-6 h-16 w-16 rounded-full bg-[#F2C4D2]"
        />

        <div className="relative z-10 max-w-3xl">
          <p className="ftv-legende text-[#4B4163]">À propos de Footoovine</p>
          <h1 className="mt-2 ftv-titre-1 text-[#1E1A24]">
            Un vide-dressing local, simple et vérifié
          </h1>
          <p className="mt-3 text-base leading-relaxed text-[#6B6573]">
            Footoovine permet d’acheter et de vendre des vêtements, chaussures, accessoires et
            produits de soin au Bénin avec un seul compte. Chaque article est contrôlé manuellement
            par notre équipe avant publication et les paiements sont protégés pendant 48 h après la
            livraison.
          </p>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-[32px] border border-[#DCD6E3] bg-white p-6 shadow-[0_12px_32px_-16px_rgba(30,26,36,0.14)] sm:p-8">
          <p className="ftv-legende text-[#4B4163]">Parcours acheteur</p>
          <h2 className="mt-1 ftv-titre-2 text-[#1E1A24]">Comment acheter sur Footoovine</h2>

          <ol className="mt-6 space-y-4">
            {buyerSteps.map(({ Icon, title, desc }) => (
              <li key={title} className="flex items-start gap-3.5 rounded-2xl bg-[#F4F1F6] p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEEAF4] text-[#4B4163]">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#1E1A24]">{title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#6B6573]">{desc}</p>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-6">
            <Link
              href="/catalogue"
              className="inline-flex h-11 items-center rounded-full bg-[#4B4163] px-6 text-xs font-bold text-white shadow-[0_12px_28px_-10px_rgba(75,65,99,0.42)] transition hover:bg-[#4B4163]"
            >
              Découvrir le catalogue
            </Link>
          </div>
        </section>

        <section className="rounded-[32px] border border-[#DCD6E3] bg-[#1E1A24] p-6 text-white shadow-[0_24px_54px_-20px_rgba(30,26,36,0.45)] sm:p-8">
          <p className="ftv-legende text-[#F2C4D2]">Parcours vendeur</p>
          <h2 className="mt-1 ftv-titre-2 text-white">Comment vendre sur Footoovine</h2>

          <div className="mt-6 rounded-2xl border border-white/15 bg-white/5 p-4">
            <p className="text-xs font-bold tracking-wide text-[#F2C4D2] uppercase">
              Avant ton premier article (une seule fois)
            </p>
            <ol className="mt-3 space-y-3">
              {sellerOnboardingSteps.map(({ Icon, title, desc }) => (
                <li key={title} className="flex items-start gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F2C4D2] text-[#1E1A24]">
                    <Icon aria-hidden="true" className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-white">{title}</h3>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#EEEAF4]">{desc}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <ol className="mt-4 space-y-4">
            {sellerSteps.map(({ Icon, title, desc }) => (
              <li key={title} className="flex items-start gap-3.5 rounded-2xl bg-[#3A3150]/80 p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#4B4163]">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">{title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#EEEAF4]">{desc}</p>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/compte/vendeur/proposer"
              className="inline-flex h-11 items-center rounded-full bg-white px-6 text-xs font-bold text-[#4B4163] transition hover:bg-[#EEEAF4]"
            >
              Proposer un article
            </Link>
            <Link
              href="/politique-de-vente"
              className="inline-flex h-11 items-center rounded-full border border-white/30 px-5 text-xs font-bold text-white transition hover:bg-white/10"
            >
              Politique de vente
            </Link>
          </div>
        </section>
      </div>
    </div>
  )
}
