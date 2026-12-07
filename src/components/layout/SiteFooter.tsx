import { Camera, Mail, MessageCircle, Phone } from 'lucide-react'
import Link from 'next/link'

import { BrandLogo } from '@/components/layout/BrandLogo'

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-[#EDE9FE] bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <Link href="/" className="inline-block">
              <BrandLogo />
            </Link>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-[#6B6880]">
              Footoovine est un vide-grenier virtuel, local et convivial permettant de donner une
              seconde vie aux vêtements, chaussures, accessoires et objets du quotidien, avec
              validation de chaque annonce avant mise en ligne.
            </p>
            <div className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#FDF2F8] px-3.5 py-1.5 text-xs font-semibold text-[#6D28D9] ring-1 ring-[#FBCFE8]">
              <span className="h-2 w-2 rounded-full bg-[#EC4899]" />
              <span>Livraison coordonnée au Bénin · Compte unique Acheteur & Vendeur</span>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold text-[#2E1065]">Navigation</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#6B6880]">
              <li>
                <Link href="/" className="transition hover:text-[#6D28D9]">
                  Page de bienvenue
                </Link>
              </li>
              <li>
                <Link href="/acheter" className="transition hover:text-[#6D28D9]">
                  Accueil & Catalogue Acheteur
                </Link>
              </li>
              <li>
                <Link href="/vendeur" className="transition hover:text-[#6D28D9]">
                  Espace Vendeur & Revenus
                </Link>
              </li>
              <li>
                <Link href="/admin" className="transition hover:text-[#6D28D9]">
                  Espace Administrateur
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold text-[#2E1065]">Contact & Réseaux</h3>
            <ul className="mt-4 space-y-3 text-sm text-[#6B6880]">
              <li className="flex items-center gap-2.5">
                <MessageCircle className="h-4 w-4 text-[#7C3AED]" />
                <span>WhatsApp Footoovine</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Camera className="h-4 w-4 text-[#EC4899]" />
                <span>Instagram @footoovine</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-[#7C3AED]" />
                <span>contact@footoovine.com</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-[#7C3AED]" />
                <span>Service client local</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-[#EDE9FE] pt-6 text-xs text-[#6B6880] sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} Footoovine — Vide-grenier virtuel, local et convivial.</p>
          <p>Validation des annonces · Paiement sécurisé · Retour acheteur sous 48 h</p>
        </div>
      </div>
    </footer>
  )
}
