// -----------------------------------------------------------------------------
// Service worker: a small script the browser can run while the app is CLOSED
// -----------------------------------------------------------------------------
// A normal page's JavaScript stops when you close the page. A service worker
// belongs to the website, not to a page. The browser wakes it up when something
// happens (here: a push message arrives), lets it do its job, and stops it again.
//
// The trip a reminder takes:
//
//   our server --> push service (Google, for Chrome) --> your phone --> this file
//
// Good to know:
// - `self` is the service worker itself. There's no `window` and no page here.
// - This is plain JavaScript in public/, because the browser loads it directly.
//   It isn't bundled, so it can't import anything from src/.
// - It doesn't store any pages for offline use. The app shows health data, so we
//   don't want extra copies of it lying around on the phone.
// -----------------------------------------------------------------------------

// A new version normally waits until every open tab is closed. This one is small
// and safe to swap, so it takes over right away.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))

// ---- A push message arrived --------------------------------------------------
self.addEventListener('push', (event) => {
  // Chrome requires that every push shows a notification. So if the message
  // can't be read, we show this instead of nothing.
  let message = { title: 'Get Better', body: 'Hey 👋 how was today?', tag: 'get-better' }
  try {
    // The server sends JSON: see PushMessage in src/lib/push.ts.
    if (event.data) message = { ...message, ...event.data.json() }
  } catch {
    // Not JSON: keep the text above.
  }

  // waitUntil = "I'm not done yet, don't stop me". Without it the browser may
  // shut the service worker down before the notification is on the screen.
  event.waitUntil(
    self.registration.showNotification(message.title, {
      body: message.body,
      icon: '/icons/icon-192.png',
      // The tiny symbol in Android's status bar. Android only uses its shape, so
      // it's a white drawing on a transparent background.
      badge: '/icons/badge-96.png',
      // Two notifications with the same tag: the new one REPLACES the old one.
      // So if the server ever sends the reminder twice, you still see only one.
      tag: message.tag,
    }),
  )
})

// ---- The notification was tapped ---------------------------------------------
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(openToday())
})

async function openToday() {
  // `clients` are the open windows/tabs of this app.
  const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
  const existing = windows[0]

  // Not open: start the app on Today.
  if (!existing) return self.clients.openWindow('/')

  // Already open: bring it to the front.
  const focused = await existing.focus()

  // On Today already? Then we're done. The page can be from YESTERDAY, because
  // phones keep apps in memory for days, but it checks that itself when it comes
  // into view (src/components/check-in/new-day-guard.tsx). If we loaded it again
  // from here too, two reloads would start at once, and something you're in the
  // middle of typing could disappear.
  if (new URL(focused.url).pathname === '/') return

  try {
    await focused.navigate('/')
  } catch {
    // A window that this service worker doesn't control can't be moved.
    await self.clients.openWindow('/')
  }
}
