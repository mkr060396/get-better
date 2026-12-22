'use client'
// -----------------------------------------------------------------------------
// NewDayGuard: never let you fill in the WRONG day by accident
// -----------------------------------------------------------------------------
// The problem: a phone can keep the app in memory for days. You check in on
// Monday, put the phone away, and open the app again on Tuesday. The screen still
// shows Monday's form with the title "Today", and a tap would overwrite Monday.
// (A past day has the same problem: its title can say "Yesterday" a day too long.)
//
// So every time the page comes into view, we compare the day it was made on with
// the day it is now. A new day? Then we hide the form right away and load the page
// again.
//
// Why a full reload, and not Next.js' router.refresh()? Nothing old can survive a
// reload. It normally happens once a day, so it doesn't matter that it's slower.
// Unsaved check-in changes aren't lost: they're in localStorage under their own
// date (see use-autosave.ts), and are saved the next time you open that day.
// -----------------------------------------------------------------------------
import { useEffect, useState, type ReactNode } from 'react'
import { getLogicalToday, shouldReloadForNewDay } from '@/lib/dates'

// sessionStorage survives a reload, but not closing the app.
const LAST_RELOAD = 'get-better:new-day-reload'

/** When we last reloaded, in milliseconds. null = never. */
function readLastReload(): number | null {
  return Number(sessionStorage.getItem(LAST_RELOAD)) || null
}

export function NewDayGuard({
  today,
  timeZone,
  children,
}: {
  /** What "today" was when the server made this page. */
  today: string
  timeZone: string
  children: ReactNode
}) {
  const [isReloading, setIsReloading] = useState(false)

  useEffect(() => {
    function check() {
      if (document.visibilityState !== 'visible') return
      try {
        const now = new Date()
        const actualToday = getLogicalToday(timeZone, now)
        if (!shouldReloadForNewDay(today, actualToday, readLastReload(), now.getTime())) return
        sessionStorage.setItem(LAST_RELOAD, String(now.getTime()))
      } catch {
        // Storage is blocked. Without it we can't prevent an endless loop, so we
        // rather don't reload at all.
        return
      }
      setIsReloading(true) // hides the old form while the new page loads
      window.location.reload()
    }

    // The ways a page can come into view:
    // - you come back from another app, or unlock the phone (visibilitychange)
    // - a computer wakes up with the page still open (focus)
    // - the browser brings back a page it had put aside (pageshow)
    // - you come from another tab in the app. Next.js keeps visited pages hidden
    //   and runs effects again when they're shown, so the direct call covers it.
    check()
    document.addEventListener('visibilitychange', check)
    window.addEventListener('focus', check)
    window.addEventListener('pageshow', check)
    return () => {
      document.removeEventListener('visibilitychange', check)
      window.removeEventListener('focus', check)
      window.removeEventListener('pageshow', check)
    }
  }, [today, timeZone])

  if (isReloading) {
    return (
      <p role="status" className="card text-center text-muted">
        A new day 🌱 One moment…
      </p>
    )
  }
  return children
}
