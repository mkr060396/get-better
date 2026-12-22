'use client'
// -----------------------------------------------------------------------------
// PwaSetup: the app parts that have to start on every page
// -----------------------------------------------------------------------------
// Shows nothing. It sits in the root layout, so it runs once when you open the app,
// no matter which page you land on. The login page counts too: the first time, that
// is where you start, and Chrome may offer to install the app right there.
// -----------------------------------------------------------------------------
import { useEffect } from 'react'
import { listenForInstallPrompt } from '@/lib/install-prompt'
import { registerServiceWorker } from '@/lib/push-client'

export function PwaSetup() {
  useEffect(() => {
    // Not awaited: the app works fine without it, only reminders need it.
    registerServiceWorker().catch((error) => console.error('Service worker failed', error))
    return listenForInstallPrompt()
  }, [])

  return null
}
