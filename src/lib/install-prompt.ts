// -----------------------------------------------------------------------------
// Can the app be installed from here? (browser only)
// -----------------------------------------------------------------------------
// When Chrome thinks the app can be installed, it fires `beforeinstallprompt`
// ONCE, on whatever page you happen to be on. If nobody listens at that moment,
// the chance is gone. So we start listening on every page (pwa-setup.tsx) and
// keep the event here until the "Install app" card in Settings needs it.
//
// This file is a tiny "store": a value outside React, plus a way to say "it
// changed". React's useSyncExternalStore reads exactly that kind of thing.
// -----------------------------------------------------------------------------

/** Chrome's event. TypeScript doesn't know it, because it isn't a web standard. */
type InstallPromptEvent = Event & { prompt: () => Promise<unknown> }

/**
 * installed: running as an app right now
 * ready:     Chrome lets us show its install dialog
 * manual:    we can't open the dialog, so explain how to do it by hand
 */
export type InstallState = 'installed' | 'ready' | 'manual'

let savedEvent: InstallPromptEvent | null = null
let justInstalled = false
const listeners = new Set<() => void>()

function notify() {
  for (const listener of listeners) listener()
}

/** Start listening. Returns a function that stops again. */
export function listenForInstallPrompt(): () => void {
  function onPrompt(event: Event) {
    event.preventDefault() // don't show Chrome's own banner; we have a button
    savedEvent = event as InstallPromptEvent
    notify()
  }
  function onInstalled() {
    savedEvent = null
    justInstalled = true
    notify()
  }

  window.addEventListener('beforeinstallprompt', onPrompt)
  window.addEventListener('appinstalled', onInstalled)
  return () => {
    window.removeEventListener('beforeinstallprompt', onPrompt)
    window.removeEventListener('appinstalled', onInstalled)
  }
}

/** For useSyncExternalStore: "call me when the state may have changed". */
export function subscribeToInstallState(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getInstallState(): InstallState {
  // "standalone" = opened from the home screen, without the browser's bar.
  if (justInstalled || window.matchMedia('(display-mode: standalone)').matches) return 'installed'
  return savedEvent ? 'ready' : 'manual'
}

/** Opens Chrome's install dialog. Each saved event only works once. */
export async function showInstallDialog(): Promise<void> {
  const event = savedEvent
  savedEvent = null
  await event?.prompt()
  notify()
}
