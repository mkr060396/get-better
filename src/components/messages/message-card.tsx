'use client'
// -----------------------------------------------------------------------------
// MessageCard: one gentle message, with a "Hide" button
// -----------------------------------------------------------------------------
// WHICH message is decided on the server (src/lib/messages.ts), and WHERE it goes in
// today-messages.tsx. This file only draws it, and reports when you've SEEN it.
//
// The low-mood message looks different: calmer, with phone numbers to call.
// -----------------------------------------------------------------------------
import { useEffect, useRef } from 'react'
import { markMessageShown } from '@/app/(app)/messages-actions'
import { SupportLinks } from '@/components/support-links'
import type { TodayMessage } from '@/lib/messages'

/** This long in view counts as "seen". Shorter can be just scrolling past. */
const SEEN_AFTER_MS = 1000
/** This much of the card has to be in view. */
const SEEN_PART = 0.6

type Props = {
  message: TodayMessage
  /** false = keep the card's space, but show nothing (see lib/message-slots.ts). */
  isVisible: boolean
  onHide: () => void
}

export function MessageCard({ message, isVisible, onHide }: Props) {
  const { key, text, alreadyShown } = message
  const cardRef = useRef<HTMLElement>(null)

  // Tell the server once the card has really been seen. That starts the cooldown, so
  // being too early is the worst mistake here: the support card could then be quiet
  // for a week without you ever having seen it.
  // The ref remembers that we did it: React can run an effect more than once, e.g.
  // when you come back to Today from another tab.
  const isReported = useRef(alreadyShown)
  useEffect(() => {
    const card = cardRef.current
    if (!card || !isVisible || isReported.current) return

    let isInView = false
    let timer: ReturnType<typeof setTimeout> | undefined

    async function report() {
      isReported.current = true
      try {
        const result = await markMessageShown({ key })
        if (!result.ok) isReported.current = false // try again next time
      } catch {
        isReported.current = false // no connection. Not worth an error on screen.
      }
    }

    // Start counting when the card is in view AND the app is in front. Anything else
    // stops the count, so it always has to be a full second in one go.
    function restartTimer() {
      clearTimeout(timer)
      if (isInView && document.visibilityState === 'visible' && !isReported.current) {
        timer = setTimeout(() => void report(), SEEN_AFTER_MS)
      }
    }

    // IntersectionObserver = the browser tells us when an element scrolls in or out
    // of view. The -64px leaves out the strip behind the tab bar at the bottom.
    const observer = new IntersectionObserver(
      (entries) => {
        isInView = (entries.at(-1)?.intersectionRatio ?? 0) >= SEEN_PART
        restartTimer()
      },
      { threshold: SEEN_PART, rootMargin: '0px 0px -64px 0px' },
    )
    observer.observe(card)
    document.addEventListener('visibilitychange', restartTimer)

    return () => {
      clearTimeout(timer)
      observer.disconnect()
      document.removeEventListener('visibilitychange', restartTimer)
    }
  }, [key, isVisible])

  const hideButton = (
    <button
      type="button"
      onClick={onHide}
      className="min-h-11 min-w-11 shrink-0 text-sm text-muted underline underline-offset-4"
    >
      Hide
    </button>
  )

  // `invisible` hides the card from everyone, screen readers and the keyboard too,
  // but keeps its empty space.
  const visibility = isVisible ? '' : 'invisible'

  if (key === 'low_mood') {
    return (
      <section ref={cardRef} aria-label="Someone to talk to" className={`card ${visibility}`}>
        <p>{text}</p>
        <SupportLinks />
        <div className="mt-2 text-center">{hideButton}</div>
      </section>
    )
  }

  return (
    <section
      ref={cardRef}
      aria-label="A message for you"
      className={`card flex items-center justify-between gap-3 bg-accent-soft py-3 ${visibility}`}
    >
      <p>{text}</p>
      {hideButton}
    </section>
  )
}
