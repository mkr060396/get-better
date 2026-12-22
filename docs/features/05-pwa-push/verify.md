# Verify: Milestone 5, PWA + push

Checked 22 Dec 2026 on `feat/pwa` (commit `6b154bb`), compared with `main`.

**Result: ready for `/finish`.** All checks are green, and the review found nothing that must or should be
fixed. One test is still open: an evening **with** a check-in, where no reminder should come (criterion 4).

## Checks

| Check | Result |
|---|---|
| Type check | ✅ |
| Tests | ✅ 112 passed, 9 files |
| Lint | ✅ |
| Build | ✅ The reminder route is dynamic (runs on every call) |

Also checked on the live app, logged out:
- `/sw.js`, `/manifest.webmanifest` and the icon load. The live `sw.js` is the same as in this branch.
- `/`, `/dashboard`, `/meds` and `/settings` redirect to the login.
- The reminder route answers 401 without a secret, and to a wrong, empty or "undefined" one.
- The security headers are there.

None of the secret names, and no Supabase secret key, are in the files the browser gets (local build).

## Done when

| # | Criterion | Verdict | Evidence |
|---|---|---|---|
| 1 | Installed on the phone, no browser bar, own icon, still logged in | ✅ | You checked it on your phone |
| 2 | Reminder switch, with calm help when blocked | ✅ | Turning it on works on computer and phone. Blocked, allowed again and a dropped connection: tried in a browser with simulated answers |
| 3 | "Send a test" shows a notification, tapping it opens Today | ✅ | The notification works on your phone. Tapping: `service-worker.test.ts`. Opening the app the next morning showed the new day (your test) |
| 4 | Reminder at 21:00–21:15, only without a check-in | ⚠️ | You got the automatic reminder on 21 Dec (exact time not noted). "None after a check-in": `reminder.test.ts`, and tried by calling the route, but not yet on a real evening |
| 5 | 401 without the right secret, or when it isn't set | ✅ | `reminder.test.ts`, plus the live calls above. "Isn't set" is only covered by the test |
| 6 | No health data and no guilt in the text | ✅ | `push.test.ts` checks both texts |

## Review findings

The `reviewer` agent read the whole diff three times. It only reads code, it doesn't run it.

**Must fix:** none. **Should fix:** none.

### Fixed since the first round

| Problem | Fix |
|---|---|
| An app left open since yesterday still showed yesterday's form, and a tap overwrote yesterday | `new-day-guard.tsx` hides the form and reloads the page when a new day has started. Used on Today and past days |
| The switch could show "On" when it was off, or turn itself on later, after a dropped connection | `reminder-card.tsx`: every failure ends in "Off", and a half-saved device is undone |
| The "blocked" text stayed after notifications were allowed again | Checked again when you come back to the app, but not in the middle of a tap |
| Chrome's install event could be missed on the login page | `PwaSetup` moved to the root layout |

### Nice to have, left alone

- Offline check-ins are only sent when you open that same day again. In the Parking lot.
- If the service worker fails to install, the switch can stay greyed out until you reload (suspected).
  Fix: stop waiting after about 10 seconds, in `push-client.ts`.
- Reloading on a new day clears a half-typed exercise or side effect. Check-in fields and notes are kept.
- Any https address is accepted as a push endpoint. Low risk: one user, and sign-ups are off.
- Logging out leaves reminders on for that device.
- An invalid time zone would stop the whole run. Can't happen through the app today.
- Screen readers may miss the status text under the switch, because it's hidden while empty.
- If Chrome's install dialog fails, the error isn't caught.
- No automatic tests for the route's grouping, sending to several devices, which addresses are public,
  the switch, or `NewDayGuard` itself (its day rule is tested).
- Two comments are slightly off: `admin.ts` says every query filters on `user_id`, but loading the devices
  can't. `reminder-card.tsx` explains the re-save with a case that is now handled elsewhere.

Not checked by Claude: `.env.example` is in git, but Claude may not open it. Make sure it has no real keys.

## Manual test list

Done:
- [x] An evening without a check-in: the reminder arrived by itself (21 Dec).
- [x] The app left open overnight: the next morning it showed the new day (22 Dec).

Still open, all on the phone:
1. [ ] **Tonight, mood or energy filled in before 21:00:** no reminder arrives.
2. [ ] **Turn the reminder off, close the app completely, open it again:** the switch still says Off. Then
   the same with On.
3. [ ] **Block notifications for the app** and open Settings in the app. Allow them again and come back: the
   switch replaces the blocked text.
4. [ ] **Tap a reminder while the app is still open from the day before:** it shows the new day, in one
   window.
