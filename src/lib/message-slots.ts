// -----------------------------------------------------------------------------
// Where does today's message go: at the top, under "Done", or nowhere?
// -----------------------------------------------------------------------------
// messages.ts decides WHICH message fits. This file decides WHERE it may appear,
// so that nothing ever moves while you're tapping:
//
//   not touched the page yet  ->  at the top, and it may still change
//   touched the page          ->  the top is locked
//   tapped "Done for today"   ->  a new message appears under the button
//
// Both places are decided here, together. When the top and the form each kept
// their own idea of it, they could disagree, and a card showed twice or nowhere.
//
// This is a REDUCER: a pure function that takes the old state plus an event ("the
// page was touched") and returns the new state. The component only passes on events
// (see today-messages.tsx), and the rules can be tested without a browser.
// -----------------------------------------------------------------------------
import type { MessageKey, TodayMessage } from '@/lib/messages'

export type SlotState = {
  /** What the server says right now. null = no message. */
  live: TodayMessage | null
  /** When the server started loading that answer, on the server's clock. */
  loadedAt: number

  /** The message that has a place at the top, or under "Done". */
  top: TodayMessage | null
  bottom: TodayMessage | null

  isTouched: boolean
  isDone: boolean
  /** Check-in changes that haven't reached the server yet: any field, and just mood. */
  hasUnsaved: boolean
  hasUnsavedMood: boolean
  /** When a change was last saved, on the server's clock: any field, and just mood. */
  savedAt: number
  moodSavedAt: number
  hidden: MessageKey[]
}

export type SlotEvent =
  | { type: 'loaded'; message: TodayMessage | null; loadedAt: number }
  | { type: 'touched' }
  | { type: 'edited'; hasMood: boolean }
  /** `stillUnsaved` = you changed more while this was being saved. */
  | { type: 'saved'; savedAt: number; stillUnsaved: boolean; moodStillUnsaved: boolean }
  | { type: 'done' }
  | { type: 'hide'; key: MessageKey }
  | { type: 'left' }

export function openSlots(start: { message: TodayMessage | null; loadedAt: number }): SlotState {
  return {
    live: start.message,
    loadedAt: start.loadedAt,
    top: start.message,
    bottom: null,
    isTouched: false,
    isDone: false,
    hasUnsaved: false,
    hasUnsavedMood: false,
    savedAt: 0,
    moodSavedAt: 0,
    hidden: [],
  }
}

export function updateSlots(state: SlotState, event: SlotEvent): SlotState {
  return giveMessageAPlace(applyEvent(state, event))
}

function applyEvent(state: SlotState, event: SlotEvent): SlotState {
  switch (event.type) {
    case 'loaded':
      return { ...state, live: event.message, loadedAt: event.loadedAt }
    case 'touched':
      return { ...state, isTouched: true }
    case 'edited':
      return {
        ...state,
        hasUnsaved: true,
        hasUnsavedMood: state.hasUnsavedMood || event.hasMood,
      }
    case 'saved': {
      const moodWasSaved = state.hasUnsavedMood && !event.moodStillUnsaved
      return {
        ...state,
        hasUnsaved: event.stillUnsaved,
        hasUnsavedMood: event.moodStillUnsaved,
        savedAt: event.savedAt,
        moodSavedAt: moodWasSaved ? event.savedAt : state.moodSavedAt,
      }
    }
    case 'done':
      return { ...state, isDone: true }
    case 'hide':
      return {
        ...state,
        hidden: [...state.hidden, event.key],
        top: state.top?.key === event.key ? null : state.top,
        bottom: state.bottom?.key === event.key ? null : state.bottom,
      }
    case 'left':
      // You went to another tab in the app. Nobody is tapping here now, so start
      // over: a message that's waiting is at the top when you come back, also if
      // you never tapped "Done".
      return { ...state, isTouched: false, isDone: false }
  }
}

function giveMessageAPlace(state: SlotState): SlotState {
  const { live, hidden } = state
  const message = live && !hidden.includes(live.key) ? live : null

  if (!state.isTouched) {
    // Only the support card has to be up to date here. For a gentle message it isn't
    // worth it: the card would blink each time an unsaved change is sent.
    const isWrong = message?.key === 'low_mood' && isOutdated(state, message)
    return { ...state, top: isWrong ? null : message, bottom: null }
  }

  // Touched: the top is locked. Under "Done" is the only place left.
  if (!state.isDone || message === null || message.key === state.top?.key) return state
  if (isOutdated(state, message)) return state // wait for the next answer

  // A card that's there keeps its place, because swapping it for a smaller one
  // would make the page jump. Only the support card may take over: it's the biggest.
  if (state.bottom !== null && message.key !== 'low_mood') return state

  return { ...state, bottom: message }
}

/**
 * Is the server's answer older than your last change? Then the message may be wrong:
 * a mood you just corrected could still bring up the support card.
 *
 * The support card only depends on MOOD, so only a change in mood makes it wait. An
 * unsaved note must never hold it back, for example when the connection is gone.
 */
function isOutdated(state: SlotState, message: TodayMessage): boolean {
  return message.key === 'low_mood'
    ? state.hasUnsavedMood || state.loadedAt < state.moodSavedAt
    : state.hasUnsaved || state.loadedAt < state.savedAt
}

/**
 * Is the card in this place on screen, or just an empty space?
 *
 * A card whose message no longer fits becomes invisible instead of being removed.
 * It also means there's never more than one card: `top` and `bottom` always have
 * different keys, and only one of them can match the server's answer.
 */
export function isSlotVisible(state: SlotState, slot: TodayMessage | null): boolean {
  return slot !== null && slot.key === state.live?.key
}
