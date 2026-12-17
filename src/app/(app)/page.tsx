// -----------------------------------------------------------------------------
// Today (/): the home screen and the evening check-in
// -----------------------------------------------------------------------------
// The pattern used on every logged-in page:
//
//   <Suspense fallback=...>   boundary: "this part waits for the request"
//     <DayView />             reads the login cookie -> request-time
//   </Suspense>
//
// With Cache Components, reading cookies outside a <Suspense> is a build
// error. That's on purpose: it keeps everything outside the boundary instant.
// The heading lives inside DayView because it shows the (per-user) date.
// -----------------------------------------------------------------------------
import { Suspense } from 'react'
import { CardSkeleton } from '@/components/page-header'
import { DayView } from '@/components/check-in/day-view'

export default function TodayPage() {
  return (
    <Suspense fallback={<CardSkeleton />}>
      <DayView />
    </Suspense>
  )
}
