import type { Metadata, Viewport } from 'next'
import { Cormorant_Garamond, Inter } from 'next/font/google'
import { AmbientParticles } from '@/components/ambient-particles'
import './globals.css'

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600'],
  variable: '--font-serif',
})

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
})

const SITE_URL = 'https://eddievo.com'
const SITE_DESCRIPTION =
  'Founder of Eddie Vo, Company — designing and building software, web experiences, and mobile apps. Writing, videos, and notes from Eddie Vo.'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Eddie Vo',
    template: '%s — Eddie Vo',
  },
  description: SITE_DESCRIPTION,
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    url: SITE_URL,
    siteName: 'Eddie Vo',
    title: 'Eddie Vo',
    description: SITE_DESCRIPTION,
    images: [
      {
        url: '/eddie-vo.jpg',
        width: 1024,
        height: 1024,
        alt: 'Portrait of Eddie Vo in a dark tailored suit',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Eddie Vo',
    description: SITE_DESCRIPTION,
    images: ['/eddie-vo.jpg'],
  },
  icons: {
    icon: [
      {
        url: '/icon-light-32x32.png',
        sizes: '32x32',
        type: 'image/png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/icon-dark-32x32.png',
        sizes: '32x32',
        type: 'image/png',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/favicon.ico',
        sizes: 'any',
      },
    ],
    apple: [
      {
        url: '/apple-icon.png',
        sizes: '180x180',
        type: 'image/png',
      },
    ],
  },
}

export const viewport: Viewport = {
  colorScheme: 'dark',
  themeColor: '#000000',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      className={`dark ${inter.variable} ${cormorant.variable} bg-background`}
    >
      <body className="antialiased font-sans">
        <AmbientParticles />
        {children}
      </body>
    </html>
  )
}
