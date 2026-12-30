import type { Metadata, Viewport } from 'next'
import './globals.css'
import './experience.css'
import './debrief.css'
import './material-learning.css'
import './ecg.css'
import './rapid-response.css'
import './challenge-benchmark.css'
import './blueprint-rounds.css'
import './clinical-case.css'
import './clinical-glass.css'
import { AppShell } from '@/components/layout/AppShell'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import Providers from './providers'
import BrowserPage from '@/components/layout/BrowserPage'
import { rapidRoundsBrand as brand } from '@/lib/brand'

export const dynamic = 'force-dynamic'

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
}

export const metadata: Metadata = {
  title: brand.title,
  description: brand.approach,
  keywords: [
    'nursing',
    'education',
    'clinical',
    'assessment',
    'scenarios',
    'healthcare',
  ],
  authors: [{ name: 'RapidRounds Team' }],
  creator: 'RapidRounds',
  publisher: 'RapidRounds',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
  ),
  openGraph: {
    title: brand.title,
    description: brand.approach,
    url: '/',
    siteName: 'RapidRounds',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'RapidRounds - Nursing Education Platform',
      },
    ],
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: brand.title,
    description: brand.approach,
    images: ['/og-image.png'],
  },
  robots: {
    index: process.env.RR_REQUIRE_TESTER_LOGIN !== 'true',
    follow: process.env.RR_REQUIRE_TESTER_LOGIN !== 'true',
    googleBot: {
      index: process.env.RR_REQUIRE_TESTER_LOGIN !== 'true',
      follow: process.env.RR_REQUIRE_TESTER_LOGIN !== 'true',
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION,
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <title>{metadata.title as string}</title>
      </head>
      <body className="font-sans" suppressHydrationWarning>
        <ErrorBoundary>
          <Providers>
            <AppShell>
              <main id="main-content">
                <BrowserPage>{children}</BrowserPage>
              </main>
            </AppShell>
          </Providers>
        </ErrorBoundary>
      </body>
    </html>
  )
}
