import type { Metadata } from 'next'
import { DM_Sans, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google'
import type { ReactNode } from 'react'

import { PoweredBy } from '@/ui/brand/powered-by'
import { SessionMenu } from '@/ui/layout/session-menu'
import { SiteHeader } from '@/ui/layout/site-header'

import '@/ui/brand/theme.css'

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-plus-jakarta',
  weight: ['600', '700', '800'],
})

const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-dm-sans',
  weight: ['400', '500', '600'],
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
  weight: ['400', '500'],
})

export const metadata: Metadata = {
  description: 'A minimal WhatsApp CRM example built on the Zapster API.',
  title: { default: 'CRM for WhatsApp', template: '%s | CRM for WhatsApp' },
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      className={`${plusJakarta.variable} ${dmSans.variable} ${jetbrainsMono.variable}`}
      lang="en"
    >
      <body className="flex min-h-screen flex-col">
        <SiteHeader>
          <SessionMenu />
        </SiteHeader>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">{children}</main>
        <footer className="border-t border-border">
          <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-5 sm:px-6">
            <PoweredBy />
            <p className="text-xs text-muted">
              Example app. Not affiliated with WhatsApp or Meta.
            </p>
          </div>
        </footer>
      </body>
    </html>
  )
}
