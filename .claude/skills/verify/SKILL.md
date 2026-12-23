---
name: verify
description: Step 3 of the feature workflow. Runs all checks, verifies every done-criterion with evidence, gets an independent review, and gives a short manual test list. Use after /implement.
disable-model-invocation: true
---

# Verify

Be strict: this, plus the reviewer, is the only review this code gets.

Read `.claude/harness.json` first: it has this project's branch name, check commands and
preview. The project's own rules are in `CLAUDE.md` (and `AGENTS.md`, if there is one).

1. Find the newest folder in `docs/features/` and read `spec.md`.
2. Run every check in `quickChecks` and `fullChecks`, and report the result of each. Run
   checks that only read the code at the same time, and a build last, on its own.
3. For each "Done when" criterion, give a verdict (✅ / ❌ / ⚠️) and the evidence: the
   test that covers it, the code path, or "needs manual check".
4. Ask the `reviewer` subagent to review everything that differs from
   `defaultBranch`, including uncommitted changes and new files, and include its findings.
5. Write a **manual test list** of at most 5 checks for me to do by hand. For an
   app, include reloading or restarting it (is everything still saved?) and one check at
   phone size. Split it in two:
   - **Now:** everything I can test before the branch is pushed.
   - **After pushing or deploying:** only what can't be tested earlier, such as on the
     `preview` (if it's set) or on a real phone.
6. Write all of the above to `verify.md` in the feature folder.
7. If anything is red or ❌, or the reviewer found a "must fix" or "should fix", list it
   and ask once: "Shall I fix these now?" On yes: fix them, add tests, run every check
   again, let the `reviewer` check the fixes, and update `verify.md`. After 2 rounds of
   fixes, stop and show me what's left. Suggest `/implement` only if the plan itself is
   wrong. Never call the feature done while a check fails.
8. When everything is green, ask me to do the "Now" tests and tell you how they went. Tick
   the ones that worked in `verify.md`. If one failed, treat it like a finding in step 7.
   When they're all ticked, say the next step is `/finish`.
