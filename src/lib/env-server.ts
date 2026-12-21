// -----------------------------------------------------------------------------
// Secrets: environment variables that only the server may see
// -----------------------------------------------------------------------------
// Separate from env.ts because of the next line: if a client component ever
// imports this file, the build fails. So a secret can't end up in the browser
// by accident.
// -----------------------------------------------------------------------------
import 'server-only'

import { required } from '@/lib/env'

export const serverEnv = {
  /** Skips Row Level Security! Only used in lib/supabase/admin.ts. */
  get supabaseSecretKey() {
    return required('SUPABASE_SECRET_KEY', process.env.SUPABASE_SECRET_KEY)
  },
  /** Signs our push messages, which proves that they come from this server. */
  get vapidPrivateKey() {
    return required('VAPID_PRIVATE_KEY', process.env.VAPID_PRIVATE_KEY)
  },
  /** A mailto: address the push service can use if something is wrong. */
  get vapidSubject() {
    return required('VAPID_SUBJECT', process.env.VAPID_SUBJECT)
  },
  /**
   * The password for /api/cron/*. This one may be undefined on purpose: the
   * route then says no to everyone (see isAuthorizedCron), instead of crashing.
   */
  get cronSecret() {
    return process.env.CRON_SECRET
  },
}
