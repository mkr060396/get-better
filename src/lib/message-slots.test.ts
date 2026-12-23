// -----------------------------------------------------------------------------
// Tests for where a message goes (run with `npm test`)
// -----------------------------------------------------------------------------
// Each test is a little story: the page opens, and then things happen.
// -----------------------------------------------------------------------------
import { describe, expect, it } from 'vitest'
import {
  isSlotVisible,
  openSlots,
  updateSlots,
  type SlotEvent,
  type SlotState,
} from '@/lib/message-slots'
import { RULES, type MessageKey, type TodayMessage } from '@/lib/messages'

const make = (key: MessageKey): TodayMessage => ({ key, text: RULES[key].text, alreadyShown: false })

/** Opens the page with a message (or null), then runs the events in order. */
function story(atOpen: MessageKey | null, ...events: SlotEvent[]): SlotState {
  const start = openSlots({ message: atOpen && make(atOpen), loadedAt: 100 })
  return events.reduce(updateSlots, start)
}

const touched: SlotEvent = { type: 'touched' }
const editedMood: SlotEvent = { type: 'edited', hasMood: true }
const editedNote: SlotEvent = { type: 'edited', hasMood: false }
const done: SlotEvent = { type: 'done' }
const left: SlotEvent = { type: 'left' }
/** Saved, and nothing new was changed in the meantime (unless the test says so). */
const saved = (savedAt: number, stillUnsaved: 'nothing' | 'note' | 'mood' = 'nothing'): SlotEvent => ({
  type: 'saved',
  savedAt,
  stillUnsaved: stillUnsaved !== 'nothing',
  moodStillUnsaved: stillUnsaved === 'mood',
})
const hide = (key: MessageKey): SlotEvent => ({ type: 'hide', key })
const loaded = (key: MessageKey | null, loadedAt: number): SlotEvent => ({
  type: 'loaded',
  message: key && make(key),
  loadedAt,
})

/** What you'd see: the key of the card in each place, or null. */
function onScreen(state: SlotState) {
  return {
    top: isSlotVisible(state, state.top) ? state.top?.key : null,
    bottom: isSlotVisible(state, state.bottom) ? state.bottom?.key : null,
  }
}

describe('the top', () => {
  it('shows the message the page opened with', () => {
    expect(onScreen(story('moved'))).toEqual({ top: 'moved', bottom: null })
  })

  it('may still change until you touch the page', () => {
    expect(onScreen(story(null, loaded('low_mood', 200)))).toEqual({ top: 'low_mood', bottom: null })
  })

  it('never gets a new card while you are tapping', () => {
    const state = story(null, touched, editedMood, saved(150), loaded('low_mood', 200))
    expect(onScreen(state)).toEqual({ top: null, bottom: null })
    expect(state.top).toBeNull() // no empty space either: that would also move things
  })

  it('keeps its space when the message stops fitting', () => {
    const state = story('short_sleep', touched, loaded(null, 200))
    expect(onScreen(state)).toEqual({ top: null, bottom: null })
    expect(state.top?.key).toBe('short_sleep')
  })
})

describe('under "Done"', () => {
  it('shows a message that started to fit because of what you logged', () => {
    const state = story(null, touched, editedMood, saved(150), loaded('low_mood', 200), done)
    expect(onScreen(state)).toEqual({ top: null, bottom: 'low_mood' })
  })

  it('does not repeat the message at the top', () => {
    expect(onScreen(story('moved', touched, done))).toEqual({ top: 'moved', bottom: null })
  })

  it('shows the support card there, and the gentle card at the top goes away', () => {
    const state = story('moved', touched, editedMood, done, saved(150), loaded('low_mood', 200))
    expect(onScreen(state)).toEqual({ top: null, bottom: 'low_mood' })
  })

  it('waits for an answer that is newer than your last change', () => {
    // The server said low_mood, you corrected the mood and tapped Done right away.
    const early = story(null, touched, loaded('low_mood', 110), editedMood, done, saved(150))
    expect(onScreen(early)).toEqual({ top: null, bottom: null })

    expect(onScreen(updateSlots(early, loaded(null, 200)))).toEqual({ top: null, bottom: null })
    expect(onScreen(updateSlots(early, loaded('low_mood', 200)))).toEqual({
      top: null,
      bottom: 'low_mood',
    })
  })

  it('shows it later when you tapped Done without a connection', () => {
    const offline = story(null, touched, editedMood, done)
    expect(onScreen(offline)).toEqual({ top: null, bottom: null })

    const online = [saved(300), loaded('low_mood', 400)].reduce(updateSlots, offline)
    expect(onScreen(online)).toEqual({ top: null, bottom: 'low_mood' })
  })

  it('keeps its space when the message stops fitting', () => {
    const state = story(null, touched, loaded('moved', 200), done, loaded(null, 300))
    expect(onScreen(state)).toEqual({ top: null, bottom: null })
    expect(state.bottom?.key).toBe('moved')
  })

  it('is not swapped for a smaller card, but the support card may take over', () => {
    const withSupport = story(null, touched, done, loaded('low_mood', 200), loaded('moved', 300))
    expect(withSupport.bottom?.key).toBe('low_mood') // invisible, but it keeps the space
    expect(onScreen(withSupport)).toEqual({ top: null, bottom: null })

    const withGentle = story(null, touched, done, loaded('moved', 200), loaded('low_mood', 300))
    expect(onScreen(withGentle)).toEqual({ top: null, bottom: 'low_mood' })
  })
})

describe('what a card waits for', () => {
  // Mood 1 is saved, and the server has answered with the support card.
  const moodIsSaved = [touched, editedMood, saved(150), loaded('low_mood', 200)]

  it('an unsaved note does not hold back the support card', () => {
    const state = story(null, ...moodIsSaved, editedNote, done)
    expect(onScreen(state)).toEqual({ top: null, bottom: 'low_mood' })
  })

  it('not even when the note was typed while the mood was being saved', () => {
    const state = story(null, touched, editedMood, editedNote, saved(150, 'note'), done, loaded('low_mood', 200))
    expect(onScreen(state)).toEqual({ top: null, bottom: 'low_mood' })
  })

  it('an unsaved mood does hold it back', () => {
    const state = story(null, ...moodIsSaved, editedMood, done)
    expect(onScreen(state)).toEqual({ top: null, bottom: null })
  })

  it('also when the mood changed again while the first one was being saved', () => {
    const state = story(null, touched, editedMood, saved(150, 'mood'), loaded('low_mood', 200), done)
    expect(onScreen(state)).toEqual({ top: null, bottom: null })
  })

  it('a note that was saved after the last answer does not hold it back either', () => {
    const state = story(null, ...moodIsSaved, editedNote, saved(300), done)
    expect(onScreen(state)).toEqual({ top: null, bottom: 'low_mood' })
  })

  it('an unsaved mood still counts when you type a note after it', () => {
    const state = story(null, ...moodIsSaved, editedMood, editedNote, done)
    expect(onScreen(state)).toEqual({ top: null, bottom: null })
  })

  it('a gentle card waits for every change', () => {
    const state = story(null, touched, loaded('moved', 200), editedNote, done)
    expect(onScreen(state)).toEqual({ top: null, bottom: null })
    expect(onScreen([saved(250), loaded('moved', 300)].reduce(updateSlots, state))).toEqual({
      top: null,
      bottom: 'moved',
    })
  })
})

describe('leaving Today and coming back', () => {
  it('does not show an outdated support card at the top', () => {
    // Mood 1 was a mistake. You correct it without a connection, and leave.
    const state = story(null, touched, editedMood, saved(150), loaded('low_mood', 200), editedMood, left)
    expect(state.top).toBeNull()

    // Later it's saved, and the server agrees that the card doesn't fit.
    expect([saved(300), loaded(null, 400)].reduce(updateSlots, state).top).toBeNull()
    // But if the mood really is that low, the card is there.
    const stillLow = [saved(300), loaded('low_mood', 400)].reduce(updateSlots, state)
    expect(onScreen(stillLow)).toEqual({ top: 'low_mood', bottom: null })
  })

  it('puts a waiting message at the top, also if you never tapped Done', () => {
    const state = story(null, touched, editedMood, saved(150), loaded('low_mood', 200), left)
    expect(onScreen(state)).toEqual({ top: 'low_mood', bottom: null })
  })

  it('also when the new answer only arrives after you left', () => {
    const state = story(null, touched, editedMood, left, saved(150), loaded('low_mood', 200))
    expect(onScreen(state)).toEqual({ top: 'low_mood', bottom: null })
  })

  it('moves a card from under "Done" to the top, so there is still only one', () => {
    const state = story(null, touched, loaded('low_mood', 200), done, left)
    expect(onScreen(state)).toEqual({ top: 'low_mood', bottom: null })
  })
})

describe('hiding', () => {
  it('removes the card, and does not bring it back in the other place', () => {
    // The server still says "moved" until the hiding is saved.
    expect(onScreen(story('moved', touched, done, hide('moved')))).toEqual({ top: null, bottom: null })
    expect(onScreen(story('moved', touched, hide('moved'), left))).toEqual({ top: null, bottom: null })
  })

  it('does not hide the support card when you hid a gentle one', () => {
    const state = story('moved', touched, hide('moved'), done, loaded('low_mood', 200))
    expect(onScreen(state)).toEqual({ top: null, bottom: 'low_mood' })
  })
})
