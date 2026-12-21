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
  paidHoursAgo?: number
  deliverySentHoursAgo: number
  buyerReturnChoice?: 'ok' | 'issue' | 'not_received'
  claimReason?: string
  claimDescription?: string
  // Sale confirmed, but the seller gave no Mobile Money number (seller's own space only).
  missingNumber?: boolean
  payoutStatus: 'En attente du retour' | 'Reversement déclenché' | 'Suspendu (réclamation)' | 'Suspendu (non-réception)'
}

export const CATEGORIES: CategoryName[] = [
  'Robes',
  'Pantalons',
  'Jupes',
  'Chemises',
  'Hauts',
  'Ensembles',
  'Vestes & manteaux',
  'Autres vêtements',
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
    title: 'Chemise bleu clair',
    category: 'Chemises',
    priceFcfa: 4500,
    condition: 'Seconde vie',
    audience: 'Homme',
    size: 'M',
    description:
      'Chemise bleu clair à fines rayures, coton doux, lavée, repassée et pliée. Col et poignets impeccables.',
    detailsNote: 'Photos vérifiées par Footoovine (face, dos et coutures sous les bras).',
    image: '/images/articles/chemise-bleue.jpg',
    sellerLabel: 'Vendeuse Cotonou-01',
    city: 'Cotonou',
    createdAtOrder: 6,
  },
  {
    id: 'art-2',
    title: 'Jupe plissée marron',
    category: 'Jupes',
    priceFcfa: 5000,
    condition: 'Seconde vie',
    audience: 'Femme',
    size: 'S',
    description:
      'Jupe courte plissée marron chocolat, ceinture à œillets. Portée deux fois, plis nets.',
    detailsNote: 'Vérifiée conforme aux critères de présentation Footoovine.',
    image: '/images/articles/jupe-marron.jpg',
    sellerLabel: 'Vendeuse Calavi-04',
    city: 'Abomey-Calavi',
    createdAtOrder: 5,
  },
  {
    id: 'art-3',
    title: 'Robe longue noire',
    category: 'Robes',
    priceFcfa: 8500,
    condition: 'Seconde vie',
    audience: 'Femme',
    size: 'M',
    description:
      'Robe longue noire satinée, bretelles fines et fente sur le côté. Tissu fluide, aucune accroche.',
    detailsNote: 'Photos complètes validées par l’équipe Footoovine.',
    image: '/images/articles/robe-noire.jpg',
    sellerLabel: 'Vendeur Cotonou-08',
    city: 'Cotonou',
    createdAtOrder: 4,
  },
  {
    id: 'art-4',
    title: 'Gilet en maille bordeaux',
    category: 'Hauts',
    priceFcfa: 5500,
    condition: 'Neuf',
    audience: 'Femme',
    size: 'M',
    description:
      'Gilet en maille bordeaux à motif jacquard blanc, boutons en bois. Jamais porté.',
    detailsNote: 'Maille contrôlée sans bouloche avant mise en ligne.',
    image: '/images/articles/gilet-bordeaux.jpg',
    sellerLabel: 'Vendeuse Porto-02',
    city: 'Porto-Novo',
    createdAtOrder: 3,
  },
  {
    id: 'art-5',
    title: 'Jean bleu délavé',
    category: 'Pantalons',
    priceFcfa: 6000,
    condition: 'Seconde vie',
    audience: 'Mixte',
    size: '40',
    description:
      'Jean bleu délavé coupe droite, denim épais, ourlet retroussé. Étiquettes encore attachées.',
    detailsNote: 'Photos vérifiées sans retouche.',
    image: '/images/articles/jean-bleu.jpg',
    sellerLabel: 'Vendeuse Cotonou-11',
    city: 'Cotonou',
    createdAtOrder: 2,
  },
  {
    id: 'art-6',
    title: 'Veste en cuir marron',
    category: 'Vestes & manteaux',
    priceFcfa: 12000,
    condition: 'Seconde vie',
    audience: 'Mixte',
    size: 'L',
    description:
      'Veste en cuir marron cognac, boutons pression et ceinture. Cuir souple, bien entretenu.',
    detailsNote: 'Cuir contrôlé : pas de craquelure ni de tache.',
    image: '/images/articles/veste-cuir.jpg',
    sellerLabel: 'Vendeuse Parakou-03',
    city: 'Parakou',
    createdAtOrder: 1,
  },
]

export const INITIAL_SELLER_SUBMISSIONS: SellerSubmission[] = [
  {
    id: 'sub-1',
    title: 'Chemise bleu clair',
    category: 'Chemises',
    priceFcfa: 4500,
    condition: 'Seconde vie',
    audience: 'Homme',
    size: 'M',
    description: 'Chemise lavée, repassée et pliée avec photos face, dos et aisselles.',
    image: '/images/articles/chemise-bleue.jpg',
    status: 'Publié',
    sold: true,
    deliveryMarkedSent: false,
  },
  {
    id: 'sub-2',
    title: 'Gilet en maille bordeaux',
    category: 'Hauts',
    priceFcfa: 5500,
    condition: 'Neuf',
    audience: 'Femme',
    size: 'M',
    description: 'Gilet neuf jamais porté, photos prises à la lumière du jour.',
    image: '/images/articles/gilet-bordeaux.jpg',
    status: 'Accepté',
  },
  {
    id: 'sub-3',
    title: 'Veste en cuir marron',
    category: 'Vestes & manteaux',
    priceFcfa: 12000,
    condition: 'Seconde vie',
    audience: 'Mixte',
    size: 'L',
    description: 'Veste en cuir propre. Photo dos à compléter si besoin.',
    image: '/images/articles/veste-cuir.jpg',
    status: 'En attente de validation',
  },
]

export const INITIAL_ORDERS: OrderRecord[] = [
  {
    id: 'CMD-2026-014',
    articleTitle: 'Jupe plissée marron',
    priceFcfa: 5000,
    deliveryFeeFcfa: 0,
    buyerName: 'Acheteuse Cotonou',
    sellerLabel: 'Vendeuse Calavi-04',
    city: 'Cotonou',
    statusLabel: 'Livraison envoyée — retour acheteur attendu (délai 48 h)',
    deliverySentHoursAgo: 8,
    payoutStatus: 'En attente du retour',
  },
  {
    id: 'CMD-2026-013',
    articleTitle: 'Chemise bleu clair',
    priceFcfa: 4500,
    deliveryFeeFcfa: 0,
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

// What people read for a payout status: the money is sent by hand, so a confirmed sale is not "déclenché".
export const payoutLabel = (status: OrderRecord['payoutStatus']) =>
  status === 'Reversement déclenché' ? 'Vente confirmée' : status

export { calculateCommissionSplit } from './rules/commission'
