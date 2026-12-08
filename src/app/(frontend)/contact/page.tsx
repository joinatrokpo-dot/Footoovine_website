import { Mail, MapPin, ShieldCheck } from 'lucide-react'
import Link from 'next/link'

import {
  InstagramLogo,
  SnapchatLogo,
  TikTokLogo,
  WhatsAppLogo,
} from '@/components/layout/SocialLogos'

const CHANNELS = [
  { name: 'WhatsApp', handle: 'footoovine.bj', desc: 'Suivi et questions rapides', Logo: WhatsAppLogo },
  { name: 'Instagram', handle: '@footoovine.bj', desc: 'Nouveautés et coups de cœur', Logo: InstagramLogo },
  { name: 'Snapchat', handle: 'footoovine.bj', desc: 'Coulisses et arrivages du jour', Logo: SnapchatLogo },
  { name: 'TikTok', handle: '@footoovine.bj', desc: 'Astuces tri et sélections', Logo: TikTokLogo },
]

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="relative overflow-hidden rounded-[32px] border border-[#E9E2F7] bg-white p-7 shadow-[0_12px_32px_-16px_rgba(46,16,101,0.14)] sm:p-10 animate-ftv-enter">
        <div aria-hidden="true" className="pointer-events-none absolute -top-16 -right-16 h-52 w-52 rounded-full bg-[#F3EEFF]" />
        <div aria-hidden="true" className="pointer-events-none absolute bottom-6 right-12 h-20 w-20 rounded-full bg-[#FBCFE8]" />

        <div className="relative z-10">
          <p className="ftv-legende text-[#6D28D9]">Contact & Réseaux</p>
          <h1 className="mt-2 ftv-titre-1 text-[#2E1065]">Une question ? Écris-nous</h1>
          <p className="mt-2 max-w-xl text-base text-[#6B6880]">
            L’équipe Footoovine t’accompagne pour tes achats, tes ventes, le suivi des livraisons
            et le traitement des réclamations.
          </p>

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {CHANNELS.map(({ name, handle, desc, Logo }) => (
              <div
                key={name}
                className="flex items-center gap-4 rounded-[24px] border border-[#E9E2F7] bg-[#FAF9FC] p-4"
              >
                <Logo className="h-10 w-10 shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-[#6B6880]">{name}</p>
                  <p className="text-base font-extrabold text-[#2E1065]">{handle}</p>
                  <p className="text-xs text-[#6B6880]">{desc}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="flex items-start gap-3 rounded-2xl border border-[#E9E2F7] bg-white p-4">
              <Mail className="mt-0.5 h-5 w-5 shrink-0 text-[#7C3AED]" />
              <div>
                <p className="text-xs font-semibold text-[#6B6880]">E-mail officiel</p>
                <p className="mt-0.5 text-sm font-bold text-[#2E1065]">contact@footoovine.bj</p>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-2xl border border-[#E9E2F7] bg-white p-4">
              <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#7C3AED]" />
              <div>
                <p className="text-xs font-semibold text-[#6B6880]">Zone d’activité</p>
                <p className="mt-0.5 text-sm font-bold text-[#2E1065]">Cotonou & villes du Bénin</p>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#F3EEFF] p-4">
            <div className="flex items-center gap-2.5 text-xs font-semibold text-[#6D28D9]">
              <ShieldCheck className="h-4 w-4 text-[#7C3AED]" />
              <span>Un souci sur une commande livrée ? Ouvre une réclamation depuis ton compte acheteur.</span>
            </div>
            <Link
              href="/compte/acheteur"
              className="inline-flex h-10 items-center rounded-full bg-[#7C3AED] px-5 text-xs font-bold text-white hover:bg-[#6D28D9]"
            >
              Mes commandes
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
