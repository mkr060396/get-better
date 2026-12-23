'use client'
// -----------------------------------------------------------------------------
// TodayMessages: keeps track of where today's message is shown
// -----------------------------------------------------------------------------
// The rules are in src/lib/message-slots.ts. This file connects them to the page:
//
//   <TodayMessages>          listens for taps, and holds the state
//     <MessageAtTop />       first place
//     ...the check-in...     reports edits, saves and "Done" (useMessageEvents)
//     <MessageUnderDone />   second place
//   </TodayMessages>
//
// The two places are far apart on the page, so they share the state through React
// CONTEXT: a value that every component inside can read, without passing it down as a
// prop through all the ones in between.
// -----------------------------------------------------------------------------
import {
  createContext,
  useContext,
  useLayoutEffect,
  useReducer,
  type Dispatch,
  type ReactNode,
} from 'react'
import { hideMessage } from '@/app/(app)/messages-actions'
import {
  isSlotVisible,
  openSlots,
  updateSlots,
  type SlotEvent,
  type SlotState,
} from '@/lib/message-slots'
import type { TodayMessage } from '@/lib/messages'
import { MessageCard } from './message-card'

// Two contexts, because the form only SENDS events. This way it doesn't render again
// each time the state changes.
const StateContext = createContext<SlotState | null>(null)
const EventContext = createContext<Dispatch<SlotEvent>>(() => {})

type Props = {
  /** The server's answer, renewed after every save. null = no message. */
  message: TodayMessage | null
  /** When the server started loading that answer. */
  loadedAt: number
  children: ReactNode
}

export function TodayMessages({ message, loadedAt, children }: Props) {
  const [state, dispatch] = useReducer(updateSlots, { message, loadedAt }, openSlots)

  // A new answer from the server? Then update the state right here, while rendering.
  // React allows that for a component's own state, and starts over before anything is
  // drawn. In an effect, you could see the old card for a moment first.
  if (loadedAt !== state.loadedAt) dispatch({ type: 'loaded', message, loadedAt })

  // Next.js keeps Today in memory when you go to another tab in the app, and runs this
  // cleanup when it hides the page.
  useLayoutEffect(() => () => dispatch({ type: 'left' }), [])

  const touch = () => {
    if (!state.isTouched) dispatch({ type: 'touched' })
  }

  return (
    <StateContext value={state}>
      <EventContext value={dispatch}>
        {/* "Capture" = we hear about it before the button itself does. The three
            together cover a finger or mouse, the keyboard, and screen readers. */}
        <div onPointerDownCapture={touch} onKeyDownCapture={touch} onClickCapture={touch}>
          {children}
        </div>
      </EventContext>
    </StateContext>
  )
}

/** For the check-in: report what happened. The function never changes. */
export function useMessageEvents(): Dispatch<SlotEvent> {
  return useContext(EventContext)
}

export function MessageAtTop() {
  const card = useSlotCard('top')
  return card && <div className="mb-4">{card}</div>
}

export function MessageUnderDone() {
  // aria-live is on a box that's always there: screen readers only announce changes
  // INSIDE an element they already know.
  return <div aria-live="polite">{useSlotCard('bottom')}</div>
}

/** The card for one of the two places, or null. */
function useSlotCard(place: 'top' | 'bottom'): ReactNode {
  const state = useContext(StateContext)
  const dispatch = useMessageEvents()
  const message = state?.[place]
  if (!state || !message) return null

  function hide(key: TodayMessage['key']) {
    dispatch({ type: 'hide', key }) // right away; the saving happens in the background
    // If saving fails, the card is simply there again the next time Today loads.
    hideMessage({ key }).catch(() => {})
  }

  // The key gives a different message a fresh card, so it's reported as seen too.
  return (
    <MessageCard
      key={message.key}
      message={message}
      isVisible={isSlotVisible(state, message)}
      onHide={() => hide(message.key)}
    />
  )
}
