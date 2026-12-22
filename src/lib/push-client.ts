// -----------------------------------------------------------------------------
// Push notifications in the browser: permission + subscription
// -----------------------------------------------------------------------------
// Turning reminders on takes three things, in this order:
//   1. a service worker, which receives the messages       (public/sw.js)
//   2. your permission to show notifications               (the browser asks)
//   3. a subscription: the browser asks its push service for an address that
//      only reaches this device. That address is what we save.
//
// Browser only: these functions use `navigator` and `window`, so call them from
// effects and click handlers, not while rendering.
// -----------------------------------------------------------------------------
import { env } from '@/lib/env'
import { urlBase64ToUint8Array } from '@/lib/push'

/**
 * unsupported: this browser can't do push
 * blocked:     you (or the browser) said no; only you can change that
 */
export type ReminderState = 'unsupported' | 'blocked' | 'off' | 'on'

function isPushSupported(): boolean {
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
}

/** Safe to call more than once: the browser reuses the one it already has. */
export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (!('serviceWorker' in navigator)) return null
  // updateViaCache 'none': always ask the server for the newest sw.js.
  return navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' })
}

export async function getSubscription(): Promise<PushSubscription | null> {
  const registration = await registerServiceWorker()
  return (await registration?.pushManager.getSubscription()) ?? null
}

export async function getReminderState(): Promise<ReminderState> {
  if (!isPushSupported()) return 'unsupported'
  if (Notification.permission === 'denied') return 'blocked'
  return (await getSubscription()) ? 'on' : 'off'
}

/**
 * Asks for permission and creates a subscription.
 * Returns null if you said no, or closed the question without answering.
 */
export async function subscribeToPush(): Promise<PushSubscription | null> {
  // Must happen right after a tap. Browsers ignore pages that ask out of nowhere.
  const permission = await Notification.requestPermission()
  if (permission !== 'granted') return null

  await registerServiceWorker()
  // `ready` waits until the service worker is running, not just downloaded.
  const { pushManager } = await navigator.serviceWorker.ready

  // An old subscription may belong to an old VAPID key, and then subscribe()
  // fails. Starting fresh avoids that.
  await (await pushManager.getSubscription())?.unsubscribe()

  return pushManager.subscribe({
    // A promise to the browser: every push shows a notification. Required.
    userVisibleOnly: true,
    // Our public key. From now on only our server can send to this address.
    applicationServerKey: urlBase64ToUint8Array(env.vapidPublicKey),
  })
}
