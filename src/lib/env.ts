// -----------------------------------------------------------------------------
// Typed access to environment variables
// -----------------------------------------------------------------------------
// Why: `process.env.X` is `string | undefined`, and a missing variable usually
// shows up as a confusing error far away from the cause. Reading them through
// this file gives one clear error message ("Missing env var: X").
//
// Getters (`get supabaseUrl()`) mean each value is only read when used, so a
// missing AI key doesn't crash pages that don't need AI.
//
// NOTE: only NEXT_PUBLIC_* variables exist in the browser. Server-only secrets
// (secret key, VAPID private key, CRON_SECRET) live in env-server.ts, so they can
// never leak into a client bundle by accident.
// -----------------------------------------------------------------------------

export function required(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(
      `Missing env var: ${name}. Copy .env.example to .env.local and fill it in.`,
    )
  }
  return value
}

export const env = {
  // Next.js only inlines NEXT_PUBLIC_* when written out literally like this
  // (process.env.NEXT_PUBLIC_X), so we can't loop over names dynamically.
  get supabaseUrl() {
    return required('NEXT_PUBLIC_SUPABASE_URL', process.env.NEXT_PUBLIC_SUPABASE_URL)
  },
  get supabasePublishableKey() {
    return required(
      'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    )
  },
  /** The public half of the push key pair. The browser needs it to subscribe. */
  get vapidPublicKey() {
    return required('NEXT_PUBLIC_VAPID_PUBLIC_KEY', process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY)
  },
}
