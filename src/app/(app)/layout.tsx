// -----------------------------------------------------------------------------
// Layout for the logged-in part of the app
// -----------------------------------------------------------------------------
// The folder name "(app)" is a ROUTE GROUP: the parentheses mean it does NOT
// appear in the URL. (app)/dashboard/page.tsx is served at /dashboard.
// It lets every logged-in screen share this layout (the tab bar) while
// /login stays outside it, with no tab bar.
//
// Note: this layout does NOT read the session itself. With Cache Components,
// awaiting the session here would block every page behind it. Instead each
// page reads it inside its own <Suspense>, and this shell renders instantly.
// -----------------------------------------------------------------------------
import { Suspense } from 'react'
import { BottomNav, NavBar } from '@/components/bottom-nav'
import { PwaSetup } from '@/components/pwa/pwa-setup'

export default function AppLayout({ children }: LayoutProps<'/'>) {
  return (
    <>
      {/* pb-28 leaves room so the last content isn't hidden under the tab bar */}
      <main className="mx-auto w-full max-w-lg px-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-28">
        {children}
      </main>
      {/* The bar reads the URL (request-time on dynamic routes), so it gets a
          boundary too. Fallback = identical bar, nothing highlighted yet. */}
      <Suspense fallback={<NavBar pathname={null} />}>
        <BottomNav />
      </Suspense>
      {/* Shows nothing: starts the service worker and listens for "can install" */}
      <PwaSetup />
    </>
  )
}
