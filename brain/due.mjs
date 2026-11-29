// Is it time for Zibble to think? He chooses when he wakes up (state.nextThinkAt).
// The schedule checks this every 15 minutes, which is cheap, and only starts his
// brain when he wanted to wake. A manual run or a knock always wakes him.
import fs from "node:fs";

const event = process.env.GITHUB_EVENT_NAME || "schedule";
let due = true;
let why = `woken by ${event}`;
if (event === "schedule") {
  try {
    const s = JSON.parse(fs.readFileSync("docs/data/state.json", "utf8"));
    const at = s.nextThinkAt ? new Date(s.nextThinkAt) : null;
    due = !at || Date.now() >= at.getTime() - 60_000;
    why = at ? `he wants to wake at ${at.toISOString()}` : "he never chose a time";
  } catch {
    why = "couldn't read his state";
  }
}
console.log(`${due ? "Time to think" : "Still busy"}: ${why}.`);
if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `due=${due}\n`);
