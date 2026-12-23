# Milestone 6: Gentle messages + low-mood safety net (size S)

Branch: `feat/gentle-messages` · Status: **approved 23 Dec 2026**

## Goal

Today sometimes shows one short, friendly message based on what you've logged. If your mood has been
very low for a while, it shows a calm card with someone to talk to instead.

## Done when

1. Each of the five rules below shows its message when its condition is met, and stays quiet when it
   isn't or when there's too little data.
2. Today shows **at most one** card at a time, and at most one gentle message per day. You can hide it,
   and the same message doesn't come back until its cooldown is over.
3. With mood 1 on the last 3 logged days, or an average of 1.5 or less over the last 5, the support card
   shows with working links to Livslinien (70 201 201, livslinien.dk) and 112. No other message shows
   while that's the case.
4. A card never appears or moves things while you're tapping. It's there when Today opens, or it shows
   under "Done for today".
5. No text contains guilt, "missed", numbers about what's lacking, or advice about medication. Nothing
   is red.
6. If loading or saving messages fails, the check-in works exactly as before.

## The rules

"Logged" = that field is filled in. Order = priority: the first one that fits, and isn't on cooldown, wins.

| # | Key | When | Cooldown | Draft text |
|---|---|---|---|---|
| 0 | `low_mood` | See criterion 3. Only looks at the last 14 days | 7 days | "Things seem heavy lately 💛 You don't have to carry it alone. Talking to someone can really help." |
| 1 | `meds_unticked` | A scheduled **medication** has no tick yesterday or the day before, and both days have a check-in | 7 days | "Some meds haven't been ticked for a couple of days. If you took them, you can tick them off on those days 🌿" |
| 2 | `short_sleep` | The latest 3 logged nights are all under 6 h, within the last 5 days | 7 days | "A few short nights lately. Maybe something calm tonight 🌙" |
| 3 | `mood_up` | The 7-day mood average is at least 0.5 higher than a week ago | 14 days | "Your mood has been climbing this past week 🌱" |
| 4 | `moved` | At least 3 exercise sessions in the last 7 days | 7 days | "You've moved 3 times or more this past week. Nice 💚" |
| 5 | `low_water` | The latest 3 logged days **before today** are all under 4 glasses, within the last 5 days | 7 days | "A glass of water might feel good right now 💧" |

## Decisions

| Question | Choice | Why |
|---|---|---|
| Where do rules run? | **On the server, when Today loads**, as pure functions | Easy to test, and no health data is sent anywhere new. |
| When does a message count as shown? | **After 1 second in view**, with the app in front, through a Server Action | Starting the cooldown too early is the worst mistake: the support card could be quiet for a week, unseen. |
| When may the top card change? | **Until you touch the page**, and again when you come back from another tab | Nobody is tapping then, so nothing can move under your finger. |
| The message history can't be loaded | **Only the support card may show** | Once too often is better than not at all. |
| Rest of that day | **The message stays until you hide it** | Opening the app twice shouldn't make it vanish. |
| Condition no longer true | **The message is gone the next time Today opens** | E.g. you corrected a wrong tap, or ticked the meds. |
| The support card shows up while a gentle card is at the top | **The top card turns invisible but keeps its space** | Still one card at a time, and nothing moves. (Found while building.) |
| Water | **Today doesn't count** | The day isn't over, so today's number is always too low. |
| Meds | **Only medications you've ticked before**, never "as needed" | A med you just added has no older ticks, and would trigger the message at once. |
| Database | **No migration** | The `messages` table already has what we need. |
| Texts | **Fixed, in the code** | The browser only sends the rule's key, so it can't save its own text. |

## Not doing

- AI-written messages, weekly summary, patterns (milestones 7 and 8)
- Messages as push notifications, or on past days, Dashboard or Meds
- A message history, or a setting to turn rules off or change limits
- Medication reminders, or anything about catching up on a dose
- Parking lot: offline sync, opening past days from the Dashboard, the redesign

## Constraints

- `requireUser()` first in both Server Actions, Zod on the input, RLS as the last line of defence.
- "Today" comes from `src/lib/dates.ts` (04:00 rule), also when turning `shown_at` into a day.
- Any field can be missing: null is never counted as 0.
- Tone rules: no guilt, no streaks, never "missed", no red, never advice about starting, stopping or
  changing meds or supplements.
- No health data in URLs or logs. Log only the database's error message, never the rule's key. Supabase
  filters become part of the address, so never filter on the key either.
- Plain Tailwind and the existing shared classes. Links and buttons at least 44 px high.

## Plan

Each step leaves the `quickChecks` (type check + tests) green.

The cards were checked on a temporary page without a login (now deleted), where nothing could be saved.
**Not tried yet:** loading and saving against the real database, on the real Today page.

- [x] **1. The rules.** Texts, limits and cooldowns in one list, and one small function per rule.
  - Files: `src/lib/messages.ts`; reuses `rollingAverage` and `DashboardDay` from `src/lib/dashboard.ts`
    and `isScheduledOn` from `src/lib/meds.ts`
  - Tests (`messages.test.ts`): each rule just above and just below its limit, gaps between days, too
    little data, old data, a new med, "as needed", and no forbidden words in any text
- [x] **2. Pick one.** Takes the days, meds and message history. Returns one message or none.
  - Files: `src/lib/messages.ts`
  - Tests: priority, cooldown's last day and the day after, hidden today, one per day, 01:30 at night
    counts as the day before, low mood blocks the rest, also during its own cooldown
- [x] **3. Load and save.** One query helper, plus "shown" and "hide" actions.
  - Files: `src/lib/messages-data.ts`, `src/lib/dashboard-data.ts` (choose how many days to load),
    `src/lib/validation/messages.ts`, `src/app/(app)/messages-actions.ts`
  - Tests (`validation/messages.test.ts`): unknown keys and extra fields are rejected
- [x] **4. The card on Today.** At the top, fixed from the moment the page opens, with a "Hide" button.
  - Files: `src/components/messages/message-card.tsx`, `src/components/check-in/day-view.tsx`
- [x] **5. After "Done for today".** Shows the message under the thank-you text, unless it's already at
  the top.
  - Files: `src/components/check-in/check-in-form.tsx`, `day-view.tsx`
- [x] **6. The support card.** Move the three support links out of Settings, so both places share them.
  - Files: `src/components/support-links.tsx`, `message-card.tsx`, `src/app/(app)/settings/page.tsx`
- [x] **7. Look at every card.** Phone size, light and dark mode, keyboard. See the first risk.
- [x] **8. Fix what the review found.** Findings 1–7 from round 1, see [`verify.md`](verify.md).
  - New: `src/lib/message-slots.ts` (where a card goes) and `src/components/messages/today-messages.tsx`
    (connects it to the page), so the top and the form can't disagree
  - Changed: `message-card.tsx`, `check-in-form.tsx`, `day-view.tsx`, `messages.ts`, `messages-data.ts`,
    `messages-actions.ts`, `dashboard-data.ts`, `use-autosave.ts`, `day/actions.ts`
  - Tests: which card goes where (top, under "Done", or none), as a pure function. Also failed
    history, and a med that started yesterday. A new day at 04:00 was tried in the browser
- [x] **9. Fix round 2 of the review.** Findings 1–3 in [`verify.md`](verify.md).
  - Files: `src/app/(app)/messages-actions.ts`, `src/lib/messages.ts`, `src/lib/message-slots.ts`,
    `check-in-form.tsx`, `use-autosave.ts`
  - Tests: finding today's rows among other messages, an unsaved note doesn't hold back the support card, an
    unsaved mood does, and no outdated support card at the top

## Risks

- **Testing can switch off the real safety card.** There's only the real database, so showing a forced
  `low_mood` card would save it as shown and start a real 7-day cooldown. While testing, force cards with
  "already shown" set, so nothing is saved. Never commit the forcing code.
- **A page can stay in memory.** Coming back from another tab in the app updates the top card. Coming back
  from another *app* the same evening doesn't, if you never tapped "Done". Then the card is there the next
  time Today loads, at the latest the next day (`NewDayGuard`).
- **Correcting the mood on a past day** and going straight back to Today can show the old support card for a
  moment, until the save is done. It fixes itself.
- **Every autosave reloads Today's data,** so the new queries run each time. Load only the days the rules
  need, at the same time as the other queries.
- **Two devices at once** can save the same message twice. Harmless: the newest one decides the cooldown.
- **No tick doesn't mean not taken.** The meds text must only be about ticking.
- **The limits are guesses.** They sit together at the top of `messages.ts`, so they're quick to change.

## Mode

`normal`, as recommended. It's plain TypeScript and React, which you know well. Save `learn` for milestone 7,
where structured AI output is new.
