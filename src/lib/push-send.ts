// -----------------------------------------------------------------------------
// Sending push messages (server only)
// -----------------------------------------------------------------------------
// The `web-push` package does the two hard parts:
// - it encrypts the message with the device's keys, so the push service in the
//   middle can't read it
// - it signs the request with our private VAPID key. The browser was given our
//   PUBLIC key when it subscribed, so the push service only accepts messages
//   from whoever has the matching private key: us
// -----------------------------------------------------------------------------
import 'server-only'

import type { SupabaseClient } from '@supabase/supabase-js'
import { sendNotification } from 'web-push'
import { env } from '@/lib/env'
import { serverEnv } from '@/lib/env-server'
import { isGoneStatus, type PushMessage } from '@/lib/push'
import type { Database, Tables } from '@/lib/supabase/database.types'
import { PushKeysSchema } from '@/lib/validation/push'

export type SubscriptionRow = Pick<
  Tables<'push_subscriptions'>,
  'id' | 'user_id' | 'endpoint' | 'keys'
>

/** How long the push service keeps trying if the phone is off: 3 hours. */
const KEEP_TRYING_SECONDS = 3 * 60 * 60

/**
 * Sends one message to each device. One device failing doesn't stop the others.
 * Devices that are gone for good are removed from the database.
 */
export async function sendPush(
  supabase: SupabaseClient<Database>,
  subscriptions: SubscriptionRow[],
  message: PushMessage,
): Promise<{ sent: number; removed: number; failed: number }> {
  // Read the keys BEFORE sending, outside the try/catch in sendToDevice. A missing
  // key isn't one device failing: nothing can be sent at all. So we let it crash
  // here, and the log says exactly which one ("Missing env var: ...").
  const vapidDetails: VapidDetails = {
    subject: serverEnv.vapidSubject,
    publicKey: env.vapidPublicKey,
    privateKey: serverEnv.vapidPrivateKey,
  }

  const results = await Promise.all(
    subscriptions.map((subscription) =>
      sendToDevice(supabase, subscription, message, vapidDetails),
    ),
  )
  const count = (result: SendResult) => results.filter((r) => r === result).length
  return { sent: count('sent'), removed: count('removed'), failed: count('failed') }
}

type SendResult = 'sent' | 'removed' | 'failed'
type VapidDetails = { subject: string; publicKey: string; privateKey: string }

async function sendToDevice(
  supabase: SupabaseClient<Database>,
  subscription: SubscriptionRow,
  message: PushMessage,
  vapidDetails: VapidDetails,
): Promise<SendResult> {
  try {
    await sendNotification(
      // `keys` is a json column, so TypeScript doesn't know its shape: check it.
      { endpoint: subscription.endpoint, keys: PushKeysSchema.parse(subscription.keys) },
      JSON.stringify(message),
      {
        vapidDetails,
        TTL: KEEP_TRYING_SECONDS,
        // "high" lets the message through while the phone sleeps in your pocket.
        urgency: 'high',
        timeout: 10_000, // give up after 10 seconds instead of hanging
      },
    )
    return 'sent'
  } catch (error) {
    const statusCode = getStatusCode(error)

    if (!isGoneStatus(statusCode)) {
      // Log only the status or the kind of error. The full error contains the
      // endpoint, and that's a secret address.
      console.error('Push failed', statusCode ?? (error instanceof Error ? error.name : 'unknown'))
      return 'failed'
    }

    const { error: deleteError } = await supabase
      .from('push_subscriptions')
      .delete()
      .eq('id', subscription.id)
      .eq('user_id', subscription.user_id)
    if (deleteError) {
      console.error('Removing an old push device failed', deleteError.message)
      return 'failed'
    }
    return 'removed'
  }
}

/** web-push puts the push service's answer in `statusCode` on its errors. */
function getStatusCode(error: unknown): number | undefined {
  if (typeof error !== 'object' || error === null || !('statusCode' in error)) return undefined
  return typeof error.statusCode === 'number' ? error.statusCode : undefined
}
