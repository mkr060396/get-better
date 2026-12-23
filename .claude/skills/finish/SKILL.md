---
name: finish
description: Step 4 of the feature workflow. Updates PLAN.md, drafts the commit and PR, runs git/gh only after I approve, and logs a one-line harness note. Use after /verify is green.
disable-model-invocation: true
---

# Finish

Read `.claude/harness.json` first: it has this project's branch name, check commands and
preview. The project's own rules are in `CLAUDE.md` (and `AGENTS.md`, if there is one).

The PR is for me, not a reviewer: it gives a clean history on GitHub, and a `preview` to
test, if the project has one. Keep the description short.

1. Find the newest folder in `docs/features/` and read `spec.md` and `verify.md`. If
   verify.md shows anything red, stop. If a "Now" test in the manual test list is still
   open, ask me how it went before you carry on.
2. Update `PLAN.md`: tick the feature's done items, set its status to ✅, and bring any
   handover notes, gotchas and decisions in it up to date.
3. Draft:
   - a conventional commit message (`feat: …`),
   - a PR description: a small summary of the problem or feature, what is changed, and how
     the logic works. No test lists: testing belongs in `/verify`.
4. Show me both. **Ask before running any git or gh command.** When I approve: commit,
   push the branch, and open the PR against `defaultBranch` with `gh pr create`.
   Remind me of the "After pushing or deploying" tests, if there are any, and do the ones
   for the `preview` before merging. I merge it myself. If the repo has no GitHub remote,
   skip the push and PR and say so.
5. Ask one question: "Anything about the harness that annoyed you this time?" If I answer,
   append one dated line to `docs/harness-notes.md` (create it if missing). If I say no,
   skip it.
6. If `docs/harness-notes.md` now has 3 or more lines since the last retro, or the same
   annoyance shows up twice, suggest running `/retro`.
7. Name the next feature in PLAN.md, so starting it is just `/spec <n>`.
