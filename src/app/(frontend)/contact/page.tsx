import type { Metadata } from 'next'
import { Mail, MapPin, ShieldCheck } from 'lucide-react'
import Link from 'next/link'

import {
  FacebookLogo,
  InstagramLogo,
  SnapchatLogo,
  TikTokLogo,
  WhatsAppLogo,
} from '@/components/layout/SocialLogos'
import { CONTACT_EMAIL, SOCIAL_URLS, WHATSAPP_NUMBER, WHATSAPP_URL } from '@/lib/socials'

export const metadata: Metadata = {
  title: 'Contact — Footoovine',
  description: 'Une question sur une commande ou une vente ? Contacte l’équipe Footoovine par WhatsApp, par e-mail ou sur nos réseaux.',
}

const CHANNELS = [
  {
    name: 'Instagram',
    handle: 'footoo.vine',
    desc: 'Nouveautés et coups de cœur',
    Logo: InstagramLogo,
    href: SOCIAL_URLS.instagram,
  },
  {
    name: 'Facebook',
    handle: 'footoo.vine',
    desc: 'Actus et nouveautés de la communauté',
    Logo: FacebookLogo,
    href: SOCIAL_URLS.facebook,
  },
  {
    name: 'TikTok',
    handle: 'footoo.vine',
    desc: 'Astuces tri et sélections',
    Logo: TikTokLogo,
    href: SOCIAL_URLS.tiktok,
  },
  {
    name: 'Snapchat',
    handle: 'footoo.vine',
    desc: 'Coulisses et arrivages du jour',
    Logo: SnapchatLogo,
    href: SOCIAL_URLS.snapchat,
  },
]

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="relative overflow-hidden rounded-[32px] border border-[#DCD6E3] bg-white p-7 shadow-[0_12px_32px_-16px_rgba(30,26,36,0.14)] sm:p-10 animate-ftv-enter">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -right-16 h-52 w-52 rounded-full bg-[#EEEAF4]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-6 right-12 h-20 w-20 rounded-full bg-[#F2C4D2]"
        />

        <div className="relative z-10">
          <p className="ftv-legende text-[#4B4163]">Contact & Réseaux</p>
          <h1 className="mt-2 ftv-titre-1 text-[#1E1A24]">Une question ? Écris-nous</h1>
          <p className="mt-2 max-w-xl text-base text-[#6B6573]">
            L’équipe Footoovine t’accompagne pour tes achats, tes ventes, le suivi des livraisons et
            le traitement des réclamations.
          </p>

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {CHANNELS.map(({ name, handle, desc, Logo, href }) => (
              <a
                key={name}
                href={href}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-4 rounded-[24px] border border-[#DCD6E3] bg-[#F4F1F6] p-4 transition hover:border-[#4B4163]"
              >
                <Logo className="h-10 w-10 shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-[#6B6573]">{name}</p>
                  <p className="text-base font-extrabold text-[#1E1A24]">{handle}</p>
                  <p className="text-xs text-[#6B6573]">{desc}</p>
                </div>
              </a>
            ))}
            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-4 rounded-[24px] border border-[#DCD6E3] bg-[#F4F1F6] p-4 transition hover:border-[#4B4163] sm:col-span-2"
            >
              <WhatsAppLogo className="h-10 w-10 shrink-0" />
              <div>
                <p className="text-xs font-semibold text-[#6B6573]">WhatsApp</p>
                <p className="text-base font-extrabold text-[#1E1A24]">{WHATSAPP_NUMBER}</p>
                <p className="text-xs text-[#6B6573]">Écris-nous directement</p>
              </div>
            </a>
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="flex items-center gap-4 rounded-[24px] bg-[#4B4163] p-4 text-white transition hover:bg-[#3A3150] sm:col-span-2"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15">
                <Mail aria-hidden="true" className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#F2C4D2]">E-mail</p>
                <p className="truncate text-base font-extrabold">{CONTACT_EMAIL}</p>
              </div>
            </a>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="flex items-start gap-3 rounded-2xl border border-[#DCD6E3] bg-white p-4">
              <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#4B4163]" />
              <div>
                <p className="text-xs font-semibold text-[#6B6573]">Zone d’activité</p>
                <p className="mt-0.5 text-sm font-bold text-[#1E1A24]">Cotonou & villes du Bénin</p>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#EEEAF4] p-4">
            <div className="flex items-center gap-2.5 text-xs font-semibold text-[#4B4163]">
              <ShieldCheck className="h-4 w-4 text-[#4B4163]" />
              <span>
                Un souci sur une commande livrée ? Ouvre une réclamation depuis ton compte client(e).
              </span>
            </div>
            <Link
              href="/compte/acheteur"
              className="inline-flex h-11 items-center rounded-full bg-[#4B4163] px-5 text-xs font-bold text-white hover:bg-[#4B4163]"
            >
              Mes commandes
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
