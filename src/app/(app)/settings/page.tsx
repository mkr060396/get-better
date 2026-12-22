// -----------------------------------------------------------------------------
// Settings (/settings)
// -----------------------------------------------------------------------------
// Already includes two things the brief says must ALWAYS be reachable:
//   - "Need someone to talk to?" support resources (Livslinien + 112)
//   - the "not medical advice" line
// Both are static content, so they're in the instant shell (no Suspense).
// The reminder and install cards ask the BROWSER for their state, not the
// database, so they don't need Suspense either. Export comes in a later milestone.
// -----------------------------------------------------------------------------
import type { Metadata } from 'next'
import { Suspense } from 'react'
import { requireUser } from '@/lib/auth'
import { CardSkeleton, PageHeader } from '@/components/page-header'
import { InstallCard } from '@/components/pwa/install-card'
import { ReminderCard } from '@/components/settings/reminder-card'
import { signOut } from './actions'

export const metadata: Metadata = { title: 'Settings' }

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" />

      <div className="flex flex-col gap-4">
        {/* id lets other screens link straight here: /settings#support */}
        <section id="support" aria-labelledby="support-heading" className="card">
          <h2 id="support-heading" className="text-lg font-semibold">
            Need someone to talk to? 💛
          </h2>
          <p className="mt-1 text-sm text-muted">
            Talking to someone can really help, on any kind of day.
          </p>
          <ul className="mt-4 flex flex-col gap-3">
            <li>
              {/* tel: links open the phone dialer on Android */}
              <a href="tel:+4570201201" className="btn-secondary w-full justify-between">
                <span>Livslinien</span>
                <span className="text-muted">70 201 201</span>
              </a>
            </li>
            <li>
              <a
                href="https://www.livslinien.dk"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary w-full justify-between"
              >
                <span>livslinien.dk</span>
                <span className="text-muted" aria-hidden="true">
                  ↗
                </span>
              </a>
            </li>
            <li>
              <a href="tel:112" className="btn-secondary w-full justify-between">
                <span>Emergency</span>
                <span className="text-muted">112</span>
              </a>
            </li>
          </ul>
        </section>

        <ReminderCard />
        <InstallCard />

        <Suspense fallback={<CardSkeleton />}>
          <AccountCard />
        </Suspense>

        <section aria-labelledby="about-heading" className="card">
          <h2 id="about-heading" className="text-lg font-semibold">
            About
          </h2>
          <p className="mt-1 text-sm text-muted">
            Get Better helps you notice how you&apos;re doing. It&apos;s not medical advice.
            Talk to your doctor before starting, stopping or changing any medication or
            supplement.
          </p>
        </section>
      </div>
    </>
  )
}

async function AccountCard() {
  const { user } = await requireUser()

  return (
    <section aria-labelledby="account-heading" className="card">
      <h2 id="account-heading" className="text-lg font-semibold">
        Account
      </h2>
      {user.email && <p className="mt-1 text-sm text-muted">Logged in as {user.email}</p>}
      {/* A form posting to a Server Action: works even before JS has loaded */}
      <form action={signOut} className="mt-4">
        <button type="submit" className="btn-secondary w-full">
          Log out
        </button>
      </form>
    </section>
  )
}
