// -----------------------------------------------------------------------------
// Root layout: wraps EVERY page (login included)
// -----------------------------------------------------------------------------
import type { Metadata, Viewport } from 'next'
import { Geist } from 'next/font/google'
import { PwaSetup } from '@/components/pwa/pwa-setup'
import './globals.css'

// next/font downloads the font at build time and self-hosts it, so there's no
// request to Google from the user's phone (better for privacy and speed).
const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
})

export const metadata: Metadata = {
  // "%s · Get Better" -> a page with title "Log in" becomes "Log in · Get Better"
  title: { default: 'Get Better', template: '%s · Get Better' },
  description: 'A gentle daily check-in for mood, sleep, meds and more.',
}

// Viewport settings matter a lot for a phone-first app:
// - viewportFit "cover" lets us draw under the Android gesture bar, and then
//   pad content with env(safe-area-inset-*) so nothing hides behind it.
// - themeColor tints the browser/status bar to match the app background.
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#faf8f5' },
    { media: '(prefers-color-scheme: dark)', color: '#121513' },
  ],
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${geistSans.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">
        {children}
        {/* Shows nothing: starts the service worker and listens for "can install" */}
        <PwaSetup />
      </body>
    </html>
  )
}
