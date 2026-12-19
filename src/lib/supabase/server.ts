// -----------------------------------------------------------------------------
// Supabase client for the SERVER (Server Components, Server Actions, Route Handlers)
// -----------------------------------------------------------------------------
// Why a separate server client?
// - On the server there's no browser storage. The login session lives in
//   cookies, so the client needs to know how to read (and sometimes write)
//   cookies for the current request. That's what the `cookies` option does.
// - `@supabase/ssr` handles splitting the session token across cookies,
//   refreshing it, etc. We just plug in Next.js' cookie store.
//
// This uses the PUBLISHABLE key (safe to expose). Access to data is still
// limited by Row Level Security, because requests carry the user's login.
// -----------------------------------------------------------------------------
import 'server-only' // build error if this file is ever imported into client code

import { createServerClient } from '@supabase/ssr'
import { io } from 'next/cache'
import { cookies } from 'next/headers'
import type { Database } from './database.types'
import { env } from '@/lib/env'

export async function createClient() {
  // `cookies()` is async in modern Next.js. Reading it makes the render
  // request-specific, so with Cache Components the caller must sit inside
  // a <Suspense> boundary (or be a Server Action / Route Handler).
  const cookieStore = await cookies()

  // "Wait for a real request before going on." Next.js can render parts of a
  // page ahead of time (prefetching), and there it doesn't allow reading the
  // clock: the answer would be out of date when the page is shown. Supabase
  // reads it as soon as the client below is created, to check if the session
  // has expired, so this line must come BEFORE that. It also covers code that
  // runs later, like getUserToday(). In Server Actions it does nothing.
  await io()

  return createServerClient<Database>(env.supabaseUrl, env.supabasePublishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options)
          }
        } catch {
          // Server Components are not allowed to set cookies (only Server
          // Actions and Route Handlers are). That's fine: the proxy
          // (src/proxy.ts) refreshes the session cookie on every request
          // anyway, so we can safely ignore the error here.
        }
      },
    },
  })
}
