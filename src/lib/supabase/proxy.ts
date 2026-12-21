// -----------------------------------------------------------------------------
// Session refresh + login redirect, run by src/proxy.ts on every request
// -----------------------------------------------------------------------------
// What is "proxy"? In Next.js 16 the old `middleware.ts` was renamed to
// `proxy.ts`. It runs BEFORE a page renders, for every matching request.
//
// Two jobs here:
// 1. Keep the login fresh. Supabase access tokens expire after ~1 hour; the
//    long-lived refresh token is used to get a new one. Doing that here means
//    every page sees a valid session and the updated cookies get sent back.
//    -> This is what makes the login "long-lived" in the installed PWA.
// 2. Optimistic redirect: not logged in -> send to /login.
//    "Optimistic" = a fast first check, NOT the real security. The real
//    checks are (a) requireUser() in each page/action and (b) RLS in Postgres.
// -----------------------------------------------------------------------------
import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import type { Database } from './database.types'
import { env } from '@/lib/env'

// Paths reachable without logging in.
// /api/cron is called by Vercel, which has no login. Those routes check
// CRON_SECRET themselves (see src/lib/reminder.ts).
const PUBLIC_PATHS = ['/login', '/api/cron']

export async function updateSession(request: NextRequest) {
  // Start with a "pass the request through" response. If Supabase refreshes
  // the token, we rebuild this response with the new cookies attached.
  let response = NextResponse.next({ request })

  const supabase = createServerClient<Database>(
    env.supabaseUrl,
    env.supabasePublishableKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet, headers) {
          // Write new cookies onto the REQUEST (so the page rendering right
          // now sees them) and onto the RESPONSE (so the browser stores them).
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value)
          }
          response = NextResponse.next({ request })
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options)
          }
          // Supabase also passes cache headers (e.g. "don't cache this
          // response") so a CDN never serves one person's cookies to another.
          for (const [key, value] of Object.entries(headers ?? {})) {
            response.headers.set(key, value)
          }
        },
      },
    },
  )

  // IMPORTANT: don't put any code between createServerClient and getClaims().
  // getClaims() verifies the login token (signature + expiry) and refreshes it
  // if needed. Unlike getSession(), it doesn't blindly trust the cookie.
  const { data } = await supabase.auth.getClaims()
  const isLoggedIn = Boolean(data?.claims?.sub) // `sub` = the user's id

  const { pathname } = request.nextUrl
  const isPublic = PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`))

  if (!isLoggedIn && !isPublic) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    url.search = '' // never carry anything from the original URL along
    return NextResponse.redirect(url)
  }

  if (isLoggedIn && pathname === '/login') {
    // Already logged in: skip the login page.
    const url = request.nextUrl.clone()
    url.pathname = '/'
    url.search = ''
    return NextResponse.redirect(url)
  }

  return response
}
