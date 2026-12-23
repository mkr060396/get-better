# Verify: Milestone 6, gentle messages + low-mood safety net

Round 3, checked 23 Dec 2026 on `feat/gentle-messages` (nothing committed yet), compared with
`origin/main`.

**Result: ready for `/finish`, after the manual tests 1–3 below.** All checks are green, and the review
found nothing that must or should be fixed. Loading and saving against the real database is the one thing
that hasn't been tried yet.

## Checks

| Check | Result |
|---|---|
| Type check | ✅ |
| Tests | ✅ 215 passed, 12 files |
| Lint | ✅ |
| Build | ✅ |

## Done when

"Browser" = tried on a temporary page without a login (now deleted), where nothing could be saved.

| # | Criterion | Verdict | Evidence |
|---|---|---|---|
| 1 | Each rule fires when it should, and stays quiet otherwise | ✅ | `messages.test.ts`: every rule above and below its limit, with gaps, old data and no data |
| 2 | One card at a time, one gentle message a day, hide + cooldown | ✅ | `messages.test.ts` (choice, cooldown), `message-slots.test.ts` (never two cards), browser. Saving "Hide" for real: manual test 2 |
| 3 | The support card shows on very low mood, with working links | ✅ | Rule: `messages.test.ts`. Place and waiting: `message-slots.test.ts`, browser. The links have the right numbers; opening the dialler: manual test 4 |
| 4 | Nothing appears or moves while you're tapping | ✅ | `message-slots.test.ts`. Browser: form moved 0 px, page height changed 0 px |
| 5 | No guilt, "missed", red or medication advice | ✅ | Test with forbidden words on every text. All cards looked at in light and dark mode |
| 6 | If messages fail, the check-in works as before | ⚠️ | From the code: a failed query is only logged, and the page still shows. Not tried with a real failure |

## Review findings, round 3

The `reviewer` agent read everything again. It ran nothing.

**Must fix:** none. **Should fix:** none.

### Fixed right away (no change in how the app behaves)

- Two missing tests around "an unsaved note must not hold back the support card". Each one was checked by
  breaking the code on purpose: they fail when they should.
- A slightly wrong comment in `use-autosave.ts`.
- A known limit, now in the spec's Risks: correcting the mood on a *past* day can show the old card on Today
  for a moment.

### Nice to have, left alone

- No automatic tests for "1 second in view", for which failed query leads to what, or for hiding a card that
  wasn't saved as shown yet. The first was tried in the browser.
- After "Hide", keyboard and screen reader users lose their place on the page. Fits milestone 9 (a11y).
- The strip behind the tab bar can be taller than the 64 px we leave out. Small effect.
- While developing, Next.js prints what the app sends to the server in your own terminal, notes included. This
  was already so before this milestone, and doesn't happen on Vercel. `logging.serverFunctions` turns it off.

### Earlier rounds

- **Round 1:** 7 findings, all fixed. The two worst: the support card's cooldown could start before you had
  seen the card, and after 04:00 the card could show nowhere.
- **Round 2:** 3 findings, all fixed. The worst: a web address to the database contained the message's key,
  which could reveal very low mood.

## Manual test list

**Before `/finish`, on the computer** (`npm run dev`, logged in). Opening Today saves a real message if one
fits, just like in normal use. Don't log a fake low mood to see the support card: it would start the real
cooldown.

1. [ ] **Log something on Today, tap "Done for today", reload.** Everything is still saved, and the
   terminal shows no line with "failed".
2. [ ] **If there's a card:** wait two seconds and reload: it's still there. Tap "Hide" and reload: it's
   gone. No card? That's fine, no rule fits right now.
3. [ ] **Turn off the internet, change something, tap "Done", turn it on again.** It says "Saved ✓" by
   itself.

**On the phone, after deploying:**

4. [ ] **Settings:** Livslinien opens the dialler. Don't call.
5. [ ] **Today:** it looks right, and nothing jumps while you tap.
