'use client'
// -----------------------------------------------------------------------------
// Bottom tab bar: Today · Dashboard · Meds · Habits · Settings
// -----------------------------------------------------------------------------
// Client Component because it needs usePathname() (the current URL, which only
// the router in the browser knows) to highlight the active tab.
//
// Accessibility:
// - <nav aria-label> tells screen readers what this list of links is.
// - aria-current="page" marks the active tab (read out as "current page").
// - Icons are aria-hidden; the visible text label is the accessible name.
// - Each tab is at least 56px tall: a big tap target.
// -----------------------------------------------------------------------------
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'

type Tab = { href: string; label: string; icon: ReactNode }

// Simple inline SVG icons (stroke = currentColor, so they follow the text colour).
// Inline SVG instead of an icon library: 5 icons don't justify a dependency.
const iconProps = {
  width: 24,
  height: 24,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
}

const TABS: Tab[] = [
  {
    href: '/',
    label: 'Today',
    // sun
    icon: (
      <svg {...iconProps}>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
    ),
  },
  {
    href: '/dashboard',
    label: 'Dashboard',
    // line chart
    icon: (
      <svg {...iconProps}>
        <path d="M3 3v18h18" />
        <path d="m7 15 4-4 3 3 5-6" />
      </svg>
    ),
  },
  {
    href: '/meds',
    label: 'Meds',
    // pill
    icon: (
      <svg {...iconProps}>
        <path d="M10.5 20.5a4.95 4.95 0 0 1-7-7l10-10a4.95 4.95 0 0 1 7 7Z" />
        <path d="m8.5 8.5 7 7" />
      </svg>
    ),
  },
  {
    href: '/habits',
    label: 'Habits',
    // circle with a check mark
    icon: (
      <svg {...iconProps}>
        <circle cx="12" cy="12" r="9" />
        <path d="m8.5 12 2.5 2.5 4.5-5" />
      </svg>
    ),
  },
  {
    href: '/settings',
    label: 'Settings',
    // sliders
    icon: (
      <svg {...iconProps}>
        <path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6" />
      </svg>
    ),
  },
]

/**
 * Reads the current URL and highlights the matching tab.
 *
 * With Cache Components, the URL of a dynamic route (/day/[date]) is only
 * known at request time, so this must render inside <Suspense> (see the
 * (app) layout). The fallback is <NavBar pathname={null} />: the same bar,
 * just without a highlight for a split second.
 */
export function BottomNav() {
  const pathname = usePathname()
  return <NavBar pathname={pathname} />
}

/** The tab bar itself. `pathname` null = no tab highlighted (loading). */
export function NavBar({ pathname }: { pathname: string | null }) {
  return (
    <nav
      aria-label="Main"
      // Fixed to the bottom. The safe-area-inset-bottom padding keeps it above
      // Android's gesture bar. (Tailwind scans comments too, so we avoid writing
      // class-like text here; it would generate a broken CSS rule.)
      className="fixed inset-x-0 bottom-0 z-10 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {TABS.map((tab) => {
          // '/' must match exactly (every path starts with '/'), plus past
          // days (/day/...), which are the same check-in screen. Other tabs
          // also match their sub-pages (e.g. /meds/123 keeps "Meds" highlighted).
          const isActive =
            pathname !== null &&
            (tab.href === '/'
              ? pathname === '/' || pathname.startsWith('/day/')
              : pathname.startsWith(tab.href))

          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={isActive ? 'page' : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-medium focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent ${
                  isActive ? 'text-accent' : 'text-muted'
                }`}
              >
                {tab.icon}
                {tab.label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
