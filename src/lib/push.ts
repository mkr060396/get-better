// -----------------------------------------------------------------------------
// Push notifications: the small parts that need no browser and no server
// -----------------------------------------------------------------------------
// Pure functions and texts, so they can be tested (push.test.ts) and used from
// both sides. Sending happens in push-send.ts, which only runs on the server.
// -----------------------------------------------------------------------------

/** What the server sends and public/sw.js shows. */
export type PushMessage = {
  title: string
  body: string
  /** A new notification replaces an old one with the same tag. */
  tag: string
}

// These texts can show up on a locked phone that others can see. So they never
// mention health, moods or meds, and never that you "missed" anything.
export const REMINDER_MESSAGE: PushMessage = {
  title: 'Get Better',
  body: 'Hey 👋 how was today?',
  tag: 'evening-reminder',
}

export const TEST_MESSAGE: PushMessage = {
  title: 'Get Better',
  body: 'It works 🌱 This is what a reminder looks like.',
  tag: 'test',
}

/**
 * Turns the public VAPID key into the format the browser wants.
 *
 * The key is stored as text ("base64url": base64 made safe for web addresses, so
 * - and _ instead of + and /, and no = at the end). The browser's subscribe()
 * wants the raw bytes. So: undo the web-safe changes, decode, copy the bytes.
 */
export function urlBase64ToUint8Array(value: string): Uint8Array<ArrayBuffer> {
  // Base64 text always has a length that divides by 4. Put the missing = back.
  const padding = '='.repeat((4 - (value.length % 4)) % 4)
  const base64 = (value + padding).replace(/-/g, '+').replace(/_/g, '/')
  const decoded = atob(base64) // one character per byte

  const bytes = new Uint8Array(decoded.length)
  for (let i = 0; i < decoded.length; i++) bytes[i] = decoded.charCodeAt(i)
  return bytes
}

/**
 * Does this answer from the push service mean "this device is gone for good"?
 * That happens when the app is uninstalled or notifications are blocked.
 * Anything else (500, 429, no network) can be temporary, so we keep the device.
 */
export function isGoneStatus(statusCode: number | undefined): boolean {
  return statusCode === 404 || statusCode === 410
}
