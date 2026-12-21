// -----------------------------------------------------------------------------
// The evening reminder: the two decisions the route has to make
// -----------------------------------------------------------------------------
// 1. Is this really Vercel calling?   isAuthorizedCron()
// 2. Does this person need a nudge?   needsReminder()
//
// They're here, and not in the route itself, so they can be tested without a
// server or a database (see reminder.test.ts).
// -----------------------------------------------------------------------------
import { createHash, timingSafeEqual } from 'node:crypto'

/** The two fields that decide whether you've checked in. */
export type CheckInRow = { mood: number | null; energy: number | null }

/**
 * Remind unless mood or energy is filled in.
 *
 * Why not just "is there a row for today"? Every tap saves itself, so one coffee
 * at noon already creates a row. That isn't the evening check-in, and it
 * shouldn't cancel the reminder.
 */
export function needsReminder(entry: CheckInRow | null): boolean {
  if (!entry) return true // nothing logged today at all
  return entry.mood === null && entry.energy === null
}

/**
 * The route is on the public internet, so anyone can call it. Vercel sends our
 * CRON_SECRET along in the Authorization header, and only that call gets in.
 */
export function isAuthorizedCron(header: string | null, secret: string | undefined): boolean {
  // Without this line, a forgotten CRON_SECRET would make "Bearer undefined" a
  // working password. No secret means nobody gets in.
  if (!secret || !header) return false

  // Why not `===`? It stops at the first wrong character, so a guess that STARTS
  // right takes a tiny bit longer, and in theory that can be measured.
  // timingSafeEqual always takes equally long, but needs two inputs of the same
  // length. Hashing both first makes sure of that.
  const hash = (text: string) => createHash('sha256').update(text).digest()
  return timingSafeEqual(hash(header), hash(`Bearer ${secret}`))
}
