'use client'
// -----------------------------------------------------------------------------
// ReminderCard: turn the evening reminder on or off for THIS device
// -----------------------------------------------------------------------------
// The browser knows best whether reminders are on here, so we ask it (in an
// effect) instead of the database. That's why the card starts out as "loading":
// while the page is built on the server, there's no browser to ask yet.
// -----------------------------------------------------------------------------
import { useEffect, useRef, useState, useTransition } from 'react'
import {
  removePushSubscription,
  savePushSubscription,
  sendTestPush,
} from '@/app/(app)/settings/actions'
import {
  getReminderState,
  getSubscription,
  subscribeToPush,
  type ReminderState,
} from '@/lib/push-client'

const FAILED = "That didn't work just now. Try again in a moment."

export function ReminderCard() {
  const [state, setState] = useState<ReminderState | 'loading'>('loading')
  const [message, setMessage] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()
  // Is a tap being handled right now? A ref, because the effect below has to read
  // the newest value without running again.
  const isBusy = useRef(false)

  useEffect(() => {
    // `active` prevents updating a card that has left the screen in the meantime.
    let active = true

    async function load() {
      // The catch covers e.g. service workers being turned off in the browser.
      const next = await getReminderState().catch(() => 'unsupported' as const)
      // You may have tapped the switch while we were asking. The tap wins.
      if (!active || isBusy.current) return
      setState(next)
      if (next !== 'on') return

      // The browser says "on", but does OUR SERVER know this device? It might not,
      // for example if the connection dropped halfway through turning it on. So we
      // save it again. If it's already there, nothing changes.
      const subscription = await getSubscription()
      if (!subscription) return
      const result = await savePushSubscription(subscription.toJSON())
      if (active && !result.ok) setMessage(result.error)
    }

    function check() {
      // Halfway through a tap the browser's answer can be wrong: it's subscribed
      // already, but our server hasn't saved it yet.
      if (document.visibilityState !== 'visible' || isBusy.current) return
      load().catch((error) => console.error('Checking the reminder failed', error))
    }

    // Now, and every time you come back to the app: you may just have allowed (or
    // blocked) notifications in the phone's settings.
    check()
    document.addEventListener('visibilitychange', check)
    return () => {
      active = false
      document.removeEventListener('visibilitychange', check)
    }
  }, [])

  /** Runs one of the actions below: clears the old message, catches surprises. */
  function run(action: () => Promise<void>) {
    setMessage(null)
    isBusy.current = true
    startTransition(async () => {
      try {
        await action()
      } catch (error) {
        console.error('Reminder action failed', error)
        setMessage(FAILED)
      } finally {
        isBusy.current = false
      }
    })
  }

  async function turnOn() {
    const subscription = await subscribeToPush()
    if (!subscription) {
      // "No thanks" and "never ask again" look different afterwards: check which.
      setState(await getReminderState())
      return
    }

    // toJSON() turns the browser's object into plain data we can send.
    // The catch covers a dropped connection: then there's no answer at all.
    const result = await savePushSubscription(subscription.toJSON()).catch((error) => {
      console.error('Saving the subscription failed', error)
      return { ok: false as const, error: FAILED }
    })
    if (!result.ok) {
      // Not saved, so nothing would ever arrive. Undo it, so the switch is honest,
      // and so it doesn't turn itself on at the next visit.
      await subscription.unsubscribe()
      setState('off')
      setMessage(result.error)
      return
    }
    setState('on')
  }

  async function turnOff() {
    const subscription = await getSubscription()
    const endpoint = subscription?.endpoint
    await subscription?.unsubscribe()
    // From here on nothing can arrive on this device, so it IS off, whatever
    // happens below.
    setState('off')

    // If this fails, the server finds out by itself: the push service answers
    // "gone" the next time, and then the row is removed (see push-send.ts).
    if (endpoint) {
      await removePushSubscription({ endpoint }).catch((error) =>
        console.error('Removing the subscription failed', error),
      )
    }
  }

  async function sendTest() {
    const subscription = await getSubscription()
    if (!subscription) return setState('off')
    const result = await sendTestPush({ endpoint: subscription.endpoint })
    setMessage(result.ok ? 'Sent. It should show up in a few seconds.' : result.error)
  }

  const isOn = state === 'on'

  return (
    <section aria-labelledby="reminder-heading" className="card">
      <h2 id="reminder-heading" className="text-lg font-semibold">
        Evening reminder
      </h2>
      <p className="mt-1 text-sm text-muted">
        A friendly nudge around 21:00, only if you haven&apos;t checked in yet.
      </p>

      {state === 'unsupported' && (
        <p className="mt-4 text-sm">
          This browser can&apos;t show reminders. Everything else works as usual.
        </p>
      )}

      {state === 'blocked' && (
        <div className="mt-4 text-sm">
          <p className="font-medium">Notifications are blocked on this device.</p>
          <p className="mt-1 text-muted">
            Want them after all? Open your phone&apos;s settings, find Get Better (or Chrome)
            under Apps, allow notifications, and come back here. Everything else works without
            them.
          </p>
        </div>
      )}

      {(state === 'loading' || state === 'off' || isOn) && (
        <div className="mt-4 flex flex-col gap-3">
          {/* role="switch" + aria-checked: a screen reader says "on" or "off".
              The text shows the same, so it never depends on colour alone. */}
          <button
            type="button"
            role="switch"
            aria-checked={isOn}
            disabled={state === 'loading' || isPending}
            onClick={() => run(isOn ? turnOff : turnOn)}
            className="btn-secondary w-full justify-between disabled:opacity-60"
          >
            <span>Remind me on this device</span>
            <span className={isOn ? 'font-semibold text-accent' : 'text-muted'}>
              {state === 'loading' ? '…' : isOn ? 'On' : 'Off'}
            </span>
          </button>

          {isOn && (
            <button
              type="button"
              disabled={isPending}
              onClick={() => run(sendTest)}
              className="min-h-11 text-sm text-muted underline underline-offset-4 disabled:opacity-60"
            >
              Send a test
            </button>
          )}
        </div>
      )}

      {/* Always in the page, so screen readers notice when the text changes. */}
      <p role="status" className="mt-2 text-center text-sm text-muted empty:hidden">
        {message}
      </p>
    </section>
  )
}
