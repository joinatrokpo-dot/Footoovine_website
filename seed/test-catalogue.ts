import type { Article } from '@/payload-types'

// Extra published listings so every category has articles while testing.
// Photos: earlier demo photos + free Unsplash photos (Unsplash License), in public/images/articles.
export type TestListing = {
  title: string
  category: string
  priceFcfa: number
  condition: Article['condition']
  audience?: Article['audience']
  size?: string
  description: string
  image: string
  sellerLabel: string
}

export const TEST_CATALOGUE: TestListing[] = [
  {
    title: 'Robe midi fluide lilas',
    category: 'Vêtements',
    priceFcfa: 6500,
    condition: 'Seconde vie',
    audience: 'Femme',
    size: 'S',
    description: 'Robe midi légère couleur lilas, tissu fluide, portée deux fois.',
    image: '/images/articles/robe-lilas.jpg',
    sellerLabel: 'Vendeuse Calavi-04',
  },
  {
    title: 'Chemise en lin naturel',
    category: 'Vêtements',
    priceFcfa: 5000,
    condition: 'Seconde vie',
    audience: 'Homme',
    size: 'L',
    description: 'Chemise en lin beige, coupe droite, idéale pour la chaleur.',
    image: '/images/articles/chemise-lin.jpg',
    sellerLabel: 'Vendeuse Cotonou-01',
  },
  {
    title: 'Jean droit taille haute',
    category: 'Vêtements',
    priceFcfa: 5500,
    condition: 'Seconde vie',
    audience: 'Femme',
    size: '38',
    description: 'Jean brut coupe droite taille haute, sans usure visible.',
    image: '/images/articles/jean-droit.jpg',
    sellerLabel: 'Vendeuse Parakou-03',
  },
  {
    title: 'Baskets blanches épurées',
    category: 'Chaussures',
    priceFcfa: 9000,
    condition: 'Seconde vie',
    audience: 'Mixte',
    size: '39',
    description: 'Baskets blanches basses, semelles propres, lacets neufs.',
    image: '/images/articles/baskets-blanches.jpg',
    sellerLabel: 'Vendeur Cotonou-08',
  },
  {
    title: 'Baskets noires semelle épaisse',
    category: 'Chaussures',
    priceFcfa: 11000,
    condition: 'Neuf',
    audience: 'Mixte',
    size: '41',
    description: 'Baskets en cuir noir, semelle blanche épaisse. Jamais portées.',
    image: '/images/articles/baskets-noires.jpg',
    sellerLabel: 'Vendeur Cotonou-08',
  },
  {
    title: 'Sac structuré & lot de chouchous satin',
    category: 'Accessoires',
    priceFcfa: 4500,
    condition: 'Neuf',
    audience: 'Femme',
    description: 'Petit sac structuré avec trois chouchous en satin assortis.',
    image: '/images/articles/sac-chouchous.jpg',
    sellerLabel: 'Vendeuse Porto-02',
  },
  {
    title: 'Sac à main rose poudré',
    category: 'Accessoires',
    priceFcfa: 8000,
    condition: 'Seconde vie',
    audience: 'Femme',
    description: 'Sac à main arrondi rose poudré, anse en cuir, intérieur propre.',
    image: '/images/articles/sac-rose.jpg',
    sellerLabel: 'Vendeuse Porto-02',
  },
  {
    title: 'Brume parfumée florale 100 ml',
    category: 'Parfumerie & soins',
    priceFcfa: 4000,
    condition: 'Neuf',
    audience: 'Mixte',
    description: 'Brume florale légère pour le corps, flacon neuf scellé.',
    image: '/images/articles/brume-florale.jpg',
    sellerLabel: 'Vendeuse Cotonou-11',
  },
  {
    title: 'Crème hydratante visage 50 ml',
    category: 'Parfumerie & soins',
    priceFcfa: 3500,
    condition: 'Neuf',
    audience: 'Mixte',
    description: 'Crème de jour hydratante, pot neuf jamais ouvert.',
    image: '/images/articles/creme-visage.jpg',
    sellerLabel: 'Vendeuse Cotonou-11',
  },
  {
    title: 'Parure collier & boucles dorés',
    category: 'Bijoux',
    priceFcfa: 15000,
    condition: 'Seconde vie',
    audience: 'Femme',
    description: 'Collier maille dorée et boucles assorties, portés pour une cérémonie.',
    image: '/images/articles/collier-dore.jpg',
    sellerLabel: 'Vendeuse Calavi-04',
  },
  {
    title: 'Lot de livres anciens reliés',
    category: 'Livres',
    priceFcfa: 7000,
    condition: 'Seconde vie',
    audience: 'Mixte',
    description: 'Dix livres anciens reliés, dos un peu marqués, pages complètes.',
    image: '/images/articles/livres-anciens.jpg',
    sellerLabel: 'Vendeuse Parakou-03',
  },
  {
    title: 'Vase soliflore blanc',
    category: 'Décoration',
    priceFcfa: 3000,
    condition: 'Seconde vie',
    audience: 'Mixte',
    description: 'Petit vase en céramique blanc mat, sans éclat.',
    image: '/images/articles/vase-blanc.jpg',
    sellerLabel: 'Vendeuse Cotonou-01',
  },
  {
    title: 'Duo de vases peints à la main',
    category: 'Décoration',
    priceFcfa: 9500,
    condition: 'Neuf',
    audience: 'Mixte',
    description: 'Deux vases en céramique aux motifs peints à la main, jamais utilisés.',
    image: '/images/articles/vases-peints.jpg',
    sellerLabel: 'Vendeuse Calavi-04',
  },
]
