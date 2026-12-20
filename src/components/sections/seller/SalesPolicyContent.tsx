import { Camera, CheckCircle2, Clock, FileText, Percent, Sparkles } from 'lucide-react'

import { calculateCommissionSplit, formatFcfa } from '@/lib/prototype-data'

export function SalesPolicyContent({ commissionRate }: { commissionRate: number }) {
  const split = calculateCommissionSplit(5000, commissionRate)

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2.5">
        <FileText className="h-5 w-5 text-[#4B4163]" />
        <h2 className="ftv-titre-2 text-[#1E1A24]">Politique de vente Footoovine</h2>
      </div>
      <p className="max-w-3xl text-sm leading-relaxed text-[#6B6573]">
        Règles applicables à tout vendeur qui propose un article sur Footoovine (CDC §5 et §10).
        Chaque mise en ligne suit un contrôle rigoureux pour garantir la confiance entre membres.
      </p>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-2xl bg-white p-5 border border-[#DCD6E3]">
          <div className="flex items-center gap-2 text-[#4B4163]">
            <Sparkles className="h-4 w-4" />
            <h3 className="text-sm font-bold text-[#1E1A24]">État et préparation</h3>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#6B6573]">
            Les vêtements doivent être lavés, repassés, soigneusement pliés et sans détérioration.
            Les chaussures, sacs, parfums et accessoires doivent être propres, complets et fidèles
            à leur description.
          </p>
        </div>

        <div className="rounded-2xl bg-white p-5 border border-[#DCD6E3]">
          <div className="flex items-center gap-2 text-[#4B4163]">
            <Camera className="h-4 w-4" />
            <h3 className="text-sm font-bold text-[#1E1A24]">Photos fidèles et nettes</h3>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#6B6573]">
            Photos réelles sans filtre ni retouche : face, dos, côtés et détails utiles (notamment
            les aisselles pour les vêtements et tout défaut éventuel). Jusqu’à 8 photos par article
            (10 Mo max chacune).
          </p>
        </div>

        <div className="rounded-2xl bg-white p-5 border border-[#DCD6E3]">
          <div className="flex items-center gap-2 text-[#4B4163]">
            <CheckCircle2 className="h-4 w-4" />
            <h3 className="text-sm font-bold text-[#1E1A24]">Double validation</h3>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#6B6573]">
            1) Tu soumets ton article pour vérification initiale par l’équipe. 2) Une fois accepté
            (ou après complément demandé), tu valides l’annonce finale avant sa publication au
            catalogue.
          </p>
        </div>

        <div className="rounded-2xl bg-white p-5 border border-[#DCD6E3]">
          <div className="flex items-center gap-2 text-[#4B4163]">
            <Percent className="h-4 w-4" />
            <h3 className="text-sm font-bold text-[#1E1A24]">
              Commission ({commissionRate} % / {split.sellerRatePercent} %)
            </h3>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#6B6573]">
            Sur un article à 5 000 FCFA, Footoovine retient{' '}
            <strong className="text-[#1E1A24]">{formatFcfa(split.commissionFcfa)}</strong> et tu
            perçois <strong className="text-[#4B4163]">{formatFcfa(split.sellerShareFcfa)}</strong>.
            La livraison est payée par l’acheteur, directement au livreur.
          </p>
        </div>

        <div className="rounded-2xl bg-white p-5 border border-[#DCD6E3] md:col-span-2">
          <div className="flex items-center gap-2 text-[#4B4163]">
            <Clock className="h-4 w-4" />
            <h3 className="text-sm font-bold text-[#1E1A24]">
              Remise au livreur & délai de reversement
            </h3>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#6B6573]">
            Dès qu’une commande est payée, tu remets le colis au livreur et cliques sur « Livraison
            envoyée ». L’acheteur reçoit une demande de confirmation 6 h plus tard et dispose d’un
            délai de <strong className="text-[#1E1A24]">48 h</strong> pour répondre. La vente
            est confirmée dès qu’il répond que tout est conforme, ou{' '}
            <strong className="text-[#1E1A24]">automatiquement passé le délai de 48 h</strong> sans
            réclamation ni alerte de non-réception. Footoovine t’envoie alors ta part sur ton numéro
            Mobile Money.
          </p>
        </div>
      </div>
    </div>
  )
}
