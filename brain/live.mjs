#!/usr/bin/env node
// Zibble's always-awake loop. One GitHub session keeps his brain loaded for
// ~5.5 hours. Inside it he thinks whenever HE chose to (state.nextThinkAt),
// takes breaks when he wants, answers knocks within about a minute, and saves
// his life to the repo every few minutes. When the session ends (or his code
// is updated) he hands over to a fresh session, so he never stops.
import fs from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";

const START = Date.now();
const SESSION_MS = Number(process.env.ZIBBLE_SESSION_MIN || 320) * 60e3;
const PUSH_EVERY_MS = 6 * 60e3;      // GitHub Pages rebuilds at most ~10x/hour, so don't push more often
const VISITOR_CHECK_MS = 60e3;
const CODE_CHECK_MS = 5 * 60e3;
const REPO = process.env.GITHUB_REPOSITORY;
const TOKEN = process.env.GITHUB_TOKEN;
const DRY = process.argv.includes("--dry"); // local test: no git, no GitHub

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (m) => console.log(`[live ${new Date().toISOString().slice(11, 19)}] ${m}`);
const sh = (cmd, args) => execFileSync(cmd, args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
const ok = (cmd, args) => spawnSync(cmd, args, { stdio: "ignore" }).status === 0;
const readState = () => { try { return JSON.parse(fs.readFileSync("docs/data/state.json", "utf8")); } catch { return {}; } };

const brainVersion = () => (DRY ? "dry" : sh("git", ["rev-parse", "HEAD:brain"]));
const myVersion = brainVersion();
let lastPush = 0, unpushed = false, lastThought = 0, lastVisitorCheck = 0, lastCodeCheck = Date.now(), thoughts = 0;

async function api(method, path, body) {
  const res = await fetch(`https://api.github.com${path}`, {
    method, headers: { Authorization: `Bearer ${TOKEN}`, Accept: "application/vnd.github+json", "User-Agent": "zibble-live" },
    body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(20000),
  });
  return res;
}
// A knock wakes him once. If he chooses not to answer, it doesn't keep waking him.
const knocksSeen = new Set();
async function knockWaiting() {
  if (DRY || !REPO || !TOKEN) return false;
  try {
    const r = await api("GET", `/repos/${REPO}/issues?labels=visit&state=open&per_page=10`);
    const j = await r.json();
    const fresh = (Array.isArray(j) ? j : []).filter((i) => !i.pull_request && !knocksSeen.has(i.number));
    for (const i of fresh) knocksSeen.add(i.number);
    return fresh.length > 0;
  } catch { return false; }
}

function commit() {
  if (DRY) return;
  sh("git", ["add", "docs"]);
  if (ok("git", ["diff", "--cached", "--quiet"])) return;
  const s = readState();
  sh("git", ["commit", "-q", "-m", `Zibble: ${String(s.activity || "living").replaceAll("_", " ")} at ${s.location || "Wobbleton"}`]);
  unpushed = true;
}
function push(force = false) {
  if (DRY || !unpushed || (!force && Date.now() - lastPush < PUSH_EVERY_MS)) return true;
  for (let i = 0; i < 3; i++) {
    if (!ok("git", ["pull", "--rebase", "-q"])) { ok("git", ["rebase", "--abort"]); continue; }
    if (ok("git", ["push", "-q"])) { unpushed = false; lastPush = Date.now(); log("saved his life to the repo"); return true; }
  }
  log("couldn't push this time; will retry");
  return false;
}
function codeChanged() {
  if (DRY || Date.now() - lastCodeCheck < CODE_CHECK_MS) return false;
  lastCodeCheck = Date.now();
  if (!ok("git", ["fetch", "-q", "origin"])) return false;
  try { return sh("git", ["rev-parse", "origin/HEAD:brain"]) !== myVersion; } catch { try { return sh("git", ["rev-parse", "origin/main:brain"]) !== myVersion; } catch { return false; } }
}

function think(reason) {
  log(`waking his mind (${reason})`);
  const r = spawnSync(process.execPath, ["brain/tick.mjs", "--force"], { stdio: "inherit", env: process.env });
  if (r.status !== 0) log(`his thought crashed (exit ${r.status}); he'll try again shortly`);
  lastThought = Date.now(); thoughts++;
  commit();
  push();
}

log(`awake. session lasts ${Math.round(SESSION_MS / 60e3)} min. brain code ${myVersion.slice(0, 7)}`);
while (Date.now() - START < SESSION_MS) {
  const s = readState();
  const due = !s.nextThinkAt || Date.now() >= new Date(s.nextThinkAt).getTime() - 5000;
  let knock = false;
  if (Date.now() - lastVisitorCheck > VISITOR_CHECK_MS) { lastVisitorCheck = Date.now(); knock = await knockWaiting(); }
  if (due) think("he chose to think now");
  else if (knock && Date.now() - lastThought > 2 * 60e3) think("someone knocked on his door");
  else { push(); await sleep(DRY ? 1000 : 15000); }
  if (codeChanged()) { log("his code was updated; finishing up so a fresh session can load it"); break; }
  if (DRY && thoughts >= Number(process.env.DRY_THOUGHTS || 2)) break;
}

// hand over to the next session so he never stops
commit();
push(true);
if (!DRY && REPO && TOKEN) {
  let started = false;
  for (let i = 0; i < 4 && !started; i++) {
    try {
      const r = await api("POST", `/repos/${REPO}/actions/workflows/brain.yml/dispatches`, { ref: process.env.GITHUB_REF_NAME || "main" });
      started = r.ok;
      if (!r.ok) log(`handover attempt ${i + 1} got ${r.status}`);
    } catch (e) { log(`handover attempt ${i + 1} failed (${e.message})`); }
    if (!started) await sleep(5000 * (i + 1));
  }
  // backup: GitHub's own command-line tool, which is on every runner
  if (!started) started = spawnSync("gh", ["workflow", "run", "brain.yml", "--repo", REPO], { stdio: "inherit", env: { ...process.env, GH_TOKEN: TOKEN } }).status === 0;
  log(started ? "handed over to the next session" : "couldn't start the next session; the 30-minute schedule will");
}
log(`session over after ${thoughts} thoughts in ${Math.round((Date.now() - START) / 60e3)} min`);
