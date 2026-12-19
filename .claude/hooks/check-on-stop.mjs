// ---------------------------------------------------------------------------
// Stop hook: runs the quick checks (type check, tests, ...) when Claude
// finishes a turn, but only if source files have changed. If one fails, it
// exits with code 2, which tells Claude Code to keep going and fix the problem
// instead of stopping.
//
// This file is the same in every project. WHAT it runs comes from
// .claude/harness.json:
//   sourcePaths  folders to watch, e.g. ["src"]
//   quickChecks  commands to run, e.g. [{ "name": "Tests", "command": "npm test" }]
//
// Written in Node (not bash) so it works the same on Windows and macOS/Linux.
// Configured in .claude/settings.json under hooks.Stop.
//
// Exit codes: 0 = fine, 2 = a check failed (Claude continues),
// 1 = the hook itself has a problem (shown to you, doesn't block Claude).
// ---------------------------------------------------------------------------

import { exec, execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";

const CONFIG = join(".claude", "harness.json");

function hookProblem(message) {
  console.error(`Stop hook: ${message}`);
  process.exit(1);
}

// Claude Code sends the hook a JSON payload on stdin.
let input = "";
for await (const chunk of process.stdin) input += chunk;
const payload = input.trim() ? JSON.parse(input) : {};

// If we already blocked once this turn and Claude is still stuck, let it stop
// instead of looping forever. The failure was reported the first time.
if (payload.stop_hook_active) process.exit(0);

// Find the project: walk up from where Claude is working until we meet the
// config file. Claude may have cd'ed into a subfolder, or be in a git worktree.
function findRoot(start) {
  for (let dir = start; dir; dir = dirname(dir)) {
    if (existsSync(join(dir, CONFIG))) return dir;
    if (dir === dirname(dir)) return null; // reached the top of the drive
  }
  return null;
}
let root = [payload.cwd, process.cwd(), process.env.CLAUDE_PROJECT_DIR]
  .filter(Boolean)
  .map(findRoot)
  .find(Boolean);
if (!root) hookProblem(`can't find ${CONFIG}. Run /add-harness to create it.`);

// Windows gotcha: the folder can come with a LOWERCASE drive letter
// ("c:\Users\..."). Vitest then loads itself twice (once per spelling of the
// path) and every test file crashes. Making it uppercase avoids that.
// A no-op on macOS/Linux, where paths don't start with a drive letter.
root = root.replace(/^[a-z]:/, (d) => d.toUpperCase());

let config;
try {
  config = JSON.parse(readFileSync(join(root, CONFIG), "utf8"));
} catch (error) {
  hookProblem(`can't read ${CONFIG}: ${error.message}`);
}
const { sourcePaths = [], quickChecks = [] } = config;
if (!sourcePaths.length || !quickChecks.length) process.exit(0);

// Only run when something in the source folders changed (uncommitted), so plain
// questions and doc edits don't trigger a full check.
let changed;
try {
  changed = execFileSync("git", ["status", "--porcelain", "--", ...sourcePaths], {
    cwd: root,
    encoding: "utf8",
    stdio: "pipe",
  });
} catch (error) {
  hookProblem(`git status failed: ${error.stderr || error.message}`);
}
if (!changed.trim()) process.exit(0);

// Run the checks at the same time (they only read the code), and collect every
// failure, so Claude can fix them all in one go.
const run = ({ name, command }) =>
  new Promise((resolve) => {
    exec(command, { cwd: root, encoding: "utf8", maxBuffer: 20 * 1024 * 1024 }, (error, stdout, stderr) => {
      if (!error) return resolve(null);
      // Keep the output short: Claude only needs the end of it to find the problem.
      const tail = `${stdout}${stderr}`.trim().split("\n").slice(-40).join("\n");
      resolve(`${name} failed (${command}). Fix this before finishing:\n\n${tail || error.message}`);
    });
  });

const failures = (await Promise.all(quickChecks.map(run))).filter(Boolean);
if (failures.length) {
  console.error(failures.join("\n\n---\n\n"));
  process.exit(2);
}
