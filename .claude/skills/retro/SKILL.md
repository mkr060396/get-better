---
name: retro
description: Occasional retrospective on the harness itself, run every few features or when something keeps annoying me. Proposes at most 3 concrete changes to skills, agents, hook or CLAUDE.md.
disable-model-invocation: true
---

# Retro

Not after every feature: only every ~3 features, or when `/finish` suggests it.
Keep it to five minutes of reading.

1. Read `docs/harness-notes.md` (the entries since the last "— retro" line) and the
   `spec.md` / `verify.md` files of the features shipped since then.
2. Compare estimated sizes in PLAN.md with how the features actually went.
3. Propose **at most 3** harness changes, each written as the exact edit (which file, what
   changes). Prefer removing friction over adding steps.
4. Apply only the ones I approve. For each, say whether it would help **every** project or
   only this one:
   - **Every project:** offer to make the same edit in the template
     (`~/projects/ai-harness`), so new projects get it. Other projects get it when I run
     `/add-harness` in them.
   - **Only this one:** put it in `CLAUDE.md` or `.claude/harness.json` if possible, not in
     the skills. Skills that differ per project are harder to update.
5. Append a dated "— retro" line to `docs/harness-notes.md` with what changed, so the next
   retro knows where to start.
