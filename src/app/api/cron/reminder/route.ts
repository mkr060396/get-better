// -----------------------------------------------------------------------------
// GET /api/cron/reminder: sends the evening reminder
// -----------------------------------------------------------------------------
// Vercel calls this every day at 21:00 Danish time (see "schedules" in
// vercel.json). What happens:
//
//   1. Check the secret                         wrong -> 401, stop
//   2. Get all devices that want reminders
//   3. For each person: checked in today?       yes -> leave them alone
//   4. Send
//
// This is a Route Handler: a file named route.ts answers HTTP requests directly,
// instead of showing a page.
//
// The answer only contains numbers: no user ids, addresses or health data.
// -----------------------------------------------------------------------------
import { getLogicalToday } from '@/lib/dates'
import { serverEnv } from '@/lib/env-server'
import { REMINDER_MESSAGE } from '@/lib/push'
import { sendPush, type SubscriptionRow } from '@/lib/push-send'
import { isAuthorizedCron, needsReminder } from '@/lib/reminder'
import { createAdminClient } from '@/lib/supabase/admin'

export async function GET(request: Request) {
  // Reading the request headers also tells Next.js that this answer can't be
  // prepared at build time: the code has to run again for every call.
  if (!isAuthorizedCron(request.headers.get('authorization'), serverEnv.cronSecret)) {
    return new Response('Unauthorized', { status: 401 })
  }

  const supabase = createAdminClient()

  const { data: subscriptions, error } = await supabase
    .from('push_subscriptions')
    .select('id, user_id, endpoint, keys')
  if (error) {
    console.error('Reminder: loading devices failed', error.message)
    return Response.json({ error: 'Could not load devices' }, { status: 500 })
  }

  // One person can have several devices (phone + computer), so group them first.
  // That way we only look up each person's day once.
  const devicesByUser = new Map<string, SubscriptionRow[]>()
  for (const subscription of subscriptions) {
    const devices = devicesByUser.get(subscription.user_id) ?? []
    devicesByUser.set(subscription.user_id, [...devices, subscription])
  }

  const total = { sent: 0, skipped: 0, removed: 0, failed: 0 }

  for (const [userId, devices] of devicesByUser) {
    const checkedIn = await hasCheckedInToday(supabase, userId)

    if (checkedIn === 'unknown') {
      // Better one quiet evening than a nudge after you've already checked in.
      total.failed += devices.length
    } else if (checkedIn) {
      total.skipped += devices.length
    } else {
      const result = await sendPush(supabase, devices, REMINDER_MESSAGE)
      total.sent += result.sent
      total.removed += result.removed
      total.failed += result.failed
    }
  }

  // A 500 makes the run show up as failed in Vercel, so problems get noticed.
  return Response.json(total, { status: total.failed > 0 ? 500 : 200 })
}

async function hasCheckedInToday(
  supabase: ReturnType<typeof createAdminClient>,
  userId: string,
): Promise<boolean | 'unknown'> {
  const settings = await supabase
    .from('settings')
    .select('timezone')
    .eq('user_id', userId) // no RLS here, so this filter is essential
    .maybeSingle()

  // "Today" is the user's day, not the server's. No settings row -> Copenhagen.
  const today = getLogicalToday(settings.data?.timezone)

  const entry = await supabase
    .from('day_entries')
    .select('mood, energy') // only what the decision needs
    .eq('user_id', userId)
    .eq('date', today)
    .maybeSingle()

  if (settings.error || entry.error) {
    console.error('Reminder: lookup failed', (settings.error ?? entry.error)?.message)
    return 'unknown'
  }
  return !needsReminder(entry.data)
}
