'use server'
// -----------------------------------------------------------------------------
// Settings Server Actions
// -----------------------------------------------------------------------------
import { redirect } from 'next/navigation'
import { requireUser } from '@/lib/auth'
import { TEST_MESSAGE } from '@/lib/push'
import { sendPush } from '@/lib/push-send'
import { createClient } from '@/lib/supabase/server'
import type { ActionResult } from '@/lib/validation/day'
import { PushEndpointSchema, PushSubscriptionSchema } from '@/lib/validation/push'

export async function signOut() {
  const supabase = await createClient()
  // Clears the session cookies (and revokes the refresh token on Supabase).
  await supabase.auth.signOut()
  redirect('/login')
}

// ---- Reminders on this device ------------------------------------------------
// A saved row in push_subscriptions = this device gets the evening reminder.
// Same 3 steps as the other actions: requireUser() -> Zod -> query (+ RLS).

/** Turn reminders on: remember where to send them. */
export async function savePushSubscription(input: unknown): Promise<ActionResult> {
  const { user, supabase } = await requireUser()
  const parsed = PushSubscriptionSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'Something about this browser looks off.' }

  // Upsert: turning it on twice on the same device updates the row that's there.
  const { error } = await supabase
    .from('push_subscriptions')
    .upsert({ user_id: user.id, ...parsed.data }, { onConflict: 'endpoint' })

  if (error) {
    console.error('savePushSubscription failed', error.message)
    return { ok: false, error: "Couldn't turn reminders on just now. Try again in a moment." }
  }
  return { ok: true, data: undefined }
}

/** Turn reminders off: forget this device. */
export async function removePushSubscription(input: unknown): Promise<ActionResult> {
  const { supabase } = await requireUser()
  const parsed = PushEndpointSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'Something went wrong.' }

  const { error } = await supabase
    .from('push_subscriptions')
    .delete()
    .eq('endpoint', parsed.data.endpoint)

  if (error) {
    console.error('removePushSubscription failed', error.message)
    return { ok: false, error: 'Something went wrong.' }
  }
  return { ok: true, data: undefined }
}

/** "Send a test": one notification, to this device only. */
export async function sendTestPush(input: unknown): Promise<ActionResult> {
  const { supabase } = await requireUser()
  const parsed = PushEndpointSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'Something went wrong.' }

  // We look the device up instead of sending to the address we were given. RLS
  // only finds your own devices, so this can't be used to message anyone else.
  const { data, error } = await supabase
    .from('push_subscriptions')
    .select('id, user_id, endpoint, keys')
    .eq('endpoint', parsed.data.endpoint)
    .maybeSingle()

  if (error) console.error('sendTestPush failed', error.message)
  const { sent } = data ? await sendPush(supabase, [data], TEST_MESSAGE) : { sent: 0 }

  if (sent === 0) {
    return { ok: false, error: "That didn't go through. Try turning reminders off and on again." }
  }
  return { ok: true, data: undefined }
}
