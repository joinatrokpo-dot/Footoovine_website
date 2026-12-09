export type ArticleCondition = 'Neuf' | 'Seconde vie'

// Who the article is for. Mixte shows up under both Femme and Homme in the catalogue.
export const ARTICLE_AUDIENCES = ['Femme', 'Homme', 'Enfant', 'Mixte'] as const
export type ArticleAudience = (typeof ARTICLE_AUDIENCES)[number]

export type ArticleStatus =
  | 'En attente de validation'
  | 'Accepté'
  | 'Refusé'
  | 'Publié'

// Categories are editable by the team (collection `categories`), so any name is valid.
export type CategoryName = string

export type PrototypeSpace = 'acheteur' | 'vendeur' | 'admin'

export interface CatalogArticle {
  id: string
  title: string
  category: CategoryName
  priceFcfa: number
  condition: ArticleCondition
  audience?: ArticleAudience
  size?: string
  description: string
  detailsNote: string
  image: string
  // Every photo, in order (image is the first one). Absent in the prototype data.
  photos?: string[]
  sellerLabel: string
  city: string
  createdAtOrder: number
}

export interface SellerSubmission {
  id: string
  title: string
  category: CategoryName
  priceFcfa: number
  condition: ArticleCondition
  audience?: ArticleAudience
  size?: string
  description: string
  image: string
  status: ArticleStatus
  adminFeedback?: string
  sold?: boolean
  deliveryMarkedSent?: boolean
}

export interface OrderRecord {
  id: string
  articleTitle: string
  priceFcfa: number
  deliveryFeeFcfa: number
  buyerName: string
  sellerLabel: string
  city: string
  statusLabel: string
  deliverySentHoursAgo: number
  buyerReturnChoice?: 'ok' | 'issue' | 'not_received'
  claimReason?: string
  claimDescription?: string
  payoutStatus: 'En attente du retour' | 'Reversement déclenché' | 'Suspendu (réclamation)' | 'Suspendu (non-réception)'
}

export const CATEGORIES: CategoryName[] = [
  'Vêtements',
  'Chaussures',
  'Accessoires',
  'Parfumerie & soins',
  'Bijoux',
  'Livres',
  'Décoration',
]

export const CLAIM_MOTIFS = [
  'Article endommagé',
  'Défaut non signalé',
  "Article différent de l'annonce",
  'Élément manquant ou incomplet',
  'Autre',
] as const

export const INITIAL_ARTICLES: CatalogArticle[] = [
  {
    id: 'art-1',
    title: 'Chemise en lin naturel',
    category: 'Vêtements',
    priceFcfa: 5000,
    condition: 'Seconde vie',
    audience: 'Homme',
    size: 'M',
    description:
      'Chemise légère en lin beige clair, coupe droite, lavée, repassée et pliée. Aucune tache ni accroc, boutons complets.',
    detailsNote: 'Photos vérifiées par Footoovine (face, dos et coutures sous les bras).',
    image: '/images/articles/chemise-lin.jpg',
    sellerLabel: 'Vendeuse Cotonou-01',
    city: 'Cotonou',
    createdAtOrder: 6,
  },
  {
    id: 'art-2',
    title: 'Robe midi fluide lilas',
    category: 'Vêtements',
    priceFcfa: 6500,
    condition: 'Seconde vie',
    audience: 'Femme',
    size: 'S',
    description:
      'Robe mi-longue à motif fleuri lilas doux, tissu fluide agréable par temps chaud. Portée deux fois, très propre.',
    detailsNote: 'Vérifiée conforme aux critères de présentation Footoovine.',
    image: '/images/articles/robe-ete.jpg',
    sellerLabel: 'Vendeuse Calavi-04',
    city: 'Abomey-Calavi',
    createdAtOrder: 5,
  },
  {
    id: 'art-3',
    title: 'Baskets blanches épurées',
    category: 'Chaussures',
    priceFcfa: 9000,
    condition: 'Seconde vie',
    audience: 'Mixte',
    size: '39',
    description:
      'Paire de baskets blanches en très bon état général, semelles propres et lacets d’origine conservés.',
    detailsNote: 'Chaussures contrôlées en très bon état avant mise en ligne.',
    image: '/images/articles/baskets-blanches.jpg',
    sellerLabel: 'Vendeur Cotonou-08',
    city: 'Cotonou',
    createdAtOrder: 4,
  },
  {
    id: 'art-4',
    title: 'Sac structuré & lot de chouchous satin',
    category: 'Accessoires',
    priceFcfa: 4500,
    condition: 'Neuf',
    audience: 'Femme',
    description:
      'Petit sac à main structuré beige-lilas accompagné de deux chouchous en satin doux. Jamais utilisés.',
    detailsNote: 'Accessoires propres et vérifiés sans retouche photo.',
    image: '/images/articles/sac-accessoires.jpg',
    sellerLabel: 'Vendeuse Porto-02',
    city: 'Porto-Novo',
    createdAtOrder: 3,
  },
  {
    id: 'art-5',
    title: 'Brume parfumée florale 100 ml',
    category: 'Parfumerie & soins',
    priceFcfa: 4000,
    condition: 'Neuf',
    audience: 'Mixte',
    description:
      'Flacon de brume corporelle florale neuve, non ouverte, conservée à l’abri de la chaleur.',
    detailsNote: 'Produit neuf conforme aux règles parfumerie et soins.',
    image: '/images/articles/brume-parfum.jpg',
    sellerLabel: 'Vendeuse Cotonou-11',
    city: 'Cotonou',
    createdAtOrder: 2,
  },
  {
    id: 'art-6',
    title: 'Jean droit taille haute',
    category: 'Vêtements',
    priceFcfa: 5500,
    condition: 'Seconde vie',
    audience: 'Femme',
    size: 'M (38)',
    description:
      'Jean bleu classique coupe droite, coton épais bien tenu, lavé et plié avec soin. Fermeture éclair impeccable.',
    detailsNote: 'Photos complètes validées par l’équipe Footoovine.',
    image: '/images/articles/jean-droit.jpg',
    sellerLabel: 'Vendeuse Parakou-03',
    city: 'Parakou',
    createdAtOrder: 1,
  },
]

export const INITIAL_SELLER_SUBMISSIONS: SellerSubmission[] = [
  {
    id: 'sub-1',
    title: 'Chemise en lin naturel',
    category: 'Vêtements',
    priceFcfa: 5000,
    condition: 'Seconde vie',
    audience: 'Homme',
    size: 'M',
    description: 'Chemise lavée, repassée et pliée avec photos face, dos et aisselles.',
    image: '/images/articles/chemise-lin.jpg',
    status: 'Publié',
    sold: true,
    deliveryMarkedSent: false,
  },
  {
    id: 'sub-2',
    title: 'Sac structuré & lot de chouchous satin',
    category: 'Accessoires',
    priceFcfa: 4500,
    condition: 'Neuf',
    audience: 'Femme',
    description: 'Lot neuf jamais utilisé, photos prises à la lumière du jour.',
    image: '/images/articles/sac-accessoires.jpg',
    status: 'Accepté',
  },
  {
    id: 'sub-3',
    title: 'Jean droit taille haute',
    category: 'Vêtements',
    priceFcfa: 5500,
    condition: 'Seconde vie',
    audience: 'Femme',
    size: 'M (38)',
    description: 'Jean coupe droite propre. Photo dos à compléter si besoin.',
    image: '/images/articles/jean-droit.jpg',
    status: 'En attente de validation',
  },
]

export const INITIAL_ORDERS: OrderRecord[] = [
  {
    id: 'CMD-2026-014',
    articleTitle: 'Robe midi fluide lilas',
    priceFcfa: 6500,
    deliveryFeeFcfa: 1000,
    buyerName: 'Acheteuse Cotonou',
    sellerLabel: 'Vendeuse Calavi-04',
    city: 'Cotonou',
    statusLabel: 'Livraison envoyée — retour acheteur attendu (délai 48 h)',
    deliverySentHoursAgo: 8,
    payoutStatus: 'En attente du retour',
  },
  {
    id: 'CMD-2026-013',
    articleTitle: 'Chemise en lin naturel',
    priceFcfa: 5000,
    deliveryFeeFcfa: 1000,
    buyerName: 'Acheteur Akpakpa',
    sellerLabel: 'Vendeuse Cotonou-01',
    city: 'Cotonou',
    statusLabel: 'Remise au coursier en préparation',
    deliverySentHoursAgo: 0,
    payoutStatus: 'En attente du retour',
  },
]

export function formatFcfa(amount: number): string {
  return `${new Intl.NumberFormat('fr-FR').format(Math.round(amount))} FCFA`
}

export { calculateCommissionSplit } from './rules/commission'

export const DELIVERY_FEE_FCFA = 1000
