'use client'
// -----------------------------------------------------------------------------
// FreshOnReturn: what's inside starts over each time you leave the page
// -----------------------------------------------------------------------------
// The problem: Next.js doesn't throw a page away when you go to another one. It hides
// it, so everything in useState is still there when you come back. That's nice for a
// half-written note, but not here. After adding a habit, "+ Add habit" would open with
// the old name in it, and a "Delete for good?" could still be open days later.
//
// The trick is the `key`. When a key changes, React throws the old components away and
// makes new ones, with fresh state. We change it at the moment the page gets hidden.
// -----------------------------------------------------------------------------
import { Fragment, useLayoutEffect, useState, type ReactNode } from 'react'

export function FreshOnReturn({ children }: { children: ReactNode }) {
  const [visit, setVisit] = useState(0)

  // An effect's cleanup also runs when Next.js hides the page, not only when it's
  // removed. The same trick is used in today-messages.tsx.
  useLayoutEffect(() => () => setVisit((current) => current + 1), [])

  return <Fragment key={visit}>{children}</Fragment>
}
