'use client'
// -----------------------------------------------------------------------------
// InstallCard: "Install app" in Settings. Hidden once the app is installed.
// -----------------------------------------------------------------------------
// useSyncExternalStore reads a value that lives outside React and re-renders
// when it changes. The third argument is the answer while the page is built on
// the server, where there's no browser to ask: we say "installed", which shows
// nothing. So people who have the app never see the card flash by.
// -----------------------------------------------------------------------------
import { useSyncExternalStore } from 'react'
import {
  getInstallState,
  showInstallDialog,
  subscribeToInstallState,
} from '@/lib/install-prompt'

export function InstallCard() {
  const state = useSyncExternalStore(subscribeToInstallState, getInstallState, () => 'installed')
  if (state === 'installed') return null

  return (
    <section aria-labelledby="install-heading" className="card">
      <h2 id="install-heading" className="text-lg font-semibold">
        Install app
      </h2>
      <p className="mt-1 text-sm text-muted">
        Put Get Better on your home screen, so it opens like any other app.
      </p>

      {state === 'ready' ? (
        <button type="button" onClick={() => showInstallDialog()} className="btn-primary mt-4 w-full">
          Install
        </button>
      ) : (
        <p className="mt-4 text-sm">
          Open your browser&apos;s menu (⋮) and choose <strong>Add to Home screen</strong> or{' '}
          <strong>Install app</strong>.
        </p>
      )}
    </section>
  )
}
