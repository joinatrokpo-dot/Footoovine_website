import { Archivo, Poppins, Rubik, Shrikhand } from 'next/font/google'

// Lavender prototype type: Archivo (wide, headings), Rubik (body), Shrikhand (wordmark).
export const archivo = Archivo({
  subsets: ['latin'],
  axes: ['wdth'],
  variable: '--font-archivo',
  display: 'swap',
})

export const rubik = Rubik({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-rubik',
  display: 'swap',
})

export const shrikhand = Shrikhand({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-shrikhand',
  display: 'swap',
})

// Footer drip menu.
export const poppins = Poppins({
  subsets: ['latin'],
  weight: ['500', '600'],
  variable: '--font-poppins',
  display: 'swap',
})
