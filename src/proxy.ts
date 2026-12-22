// -----------------------------------------------------------------------------
// Next.js Proxy (formerly "middleware") — runs before every matching request
// -----------------------------------------------------------------------------
// The logic lives in lib/supabase/proxy.ts; this file only wires it up and
// decides WHICH requests it runs on (the `matcher`).
// -----------------------------------------------------------------------------
import type { NextRequest } from 'next/server'
import { updateSession } from '@/lib/supabase/proxy'

export async function proxy(request: NextRequest) {
  return updateSession(request)
}

export const config = {
  matcher: [
    // Run on everything EXCEPT static files. Without this, the auth redirect
    // would also block CSS/JS/images and the login page would look broken.
    // The two PWA files are excluded as well. The browser fetches the manifest
    // without login cookies, and it refuses a service worker (sw.js) that
    // answers with a redirect.
    '/((?!_next/static|_next/image|favicon.ico|manifest\\.webmanifest$|sw\\.js$|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
}
