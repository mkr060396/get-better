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
   phone size. If `preview` is set, do that one there, once the branch is pushed.
6. Write all of the above to `verify.md` in the feature folder.
7. If anything is red, ❌ or a "must fix" from the reviewer, list it and suggest going
   back to `/implement`. Never call the feature done while a check fails. If everything
   is green, say the next step is `/finish`.
