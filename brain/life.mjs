// What Zibble's activities ACTUALLY do. Nothing here is pretend: every activity
// runs real code and leaves proof (an article he read, a fish in his bucket, a
// drawing on disk, the real moon phase...). tick.mjs calls doActivity() for every
// activity he chooses, and the proof shows up in his debug console.
import os from "node:os";
import { execSync } from "node:child_process";

export const UA = { "User-Agent": "ZibbleOfWobbleton/1.0 (an autonomous noodle living on GitHub)" };

// ---------------------------------------------------------------- the machine he's running on
export function systemInfo() {
  const cpus = os.cpus() || [];
  let gpu = "none (GitHub's free machines have no graphics card; he thinks on the CPU)";
  try {
    const out = execSync("nvidia-smi --query-gpu=name,memory.total --format=csv,noheader", { stdio: ["ignore", "pipe", "ignore"], timeout: 3000 }).toString().trim();
    if (out) gpu = out;
  } catch {}
  return {
    os: `${os.type()} ${os.release()} (${os.arch()})`,
    cpu: cpus[0]?.model?.trim() || "unknown",
    cores: cpus.length,
    ramTotalGB: +(os.totalmem() / 1e9).toFixed(1),
    ramFreeGB: +(os.freemem() / 1e9).toFixed(1),
    load: os.loadavg().map((x) => +x.toFixed(2)),
    gpu,
    node: process.version,
    runner: process.env.GITHUB_ACTIONS ? "GitHub Actions (free Linux runner)" : "local computer",
  };
}

// ---------------------------------------------------------------- the internet (Wikipedia)
async function getJSON(url) {
  try {
    const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(20000) });
    if (!res.ok) return null;
    return await res.json();
  } catch { return null; }
}
const STOP = new Set("a an the of for to in on at and or with about my your his her its is are be do how what why who when where which that this those these some any really very much more most best new old silly wobbly noodle zibble".split(" "));
// Goofy queries ("rhyme scheme for wobbly noodle") rarely match an article, so try simpler versions too.
function simplerQueries(q) {
  const words = String(q).toLowerCase().replace(/[^a-z0-9 ]+/g, " ").split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w));
  const out = [];
  if (words.length >= 2) out.push(words.slice(0, 2).join(" "), words.slice(-2).join(" "));
  out.push(...[...words].sort((a, b) => b.length - a.length));
  return [...new Set(out)].slice(0, 5);
}
async function summary(title) {
  const s = await getJSON(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replaceAll(" ", "_"))}`);
  if (!s?.extract) return null;
  return { title: s.title, url: s.content_urls?.desktop?.page || `https://en.wikipedia.org/wiki/${encodeURIComponent(title)}`, extract: s.extract.slice(0, 2500) };
}
/** Search Wikipedia for a topic and read the best article's summary. */
export async function research(query) {
  const tried = [];
  for (const q of [String(query).slice(0, 100), ...simplerQueries(query)]) {
    if (!q || tried.includes(q)) continue;
    tried.push(q);
    const r = await getJSON(`https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(q)}&format=json&srlimit=1`);
    const hit = r?.query?.search?.[0];
    if (hit) { const s = await summary(hit.title); if (s) return { ...s, query: q, tried }; }
  }
  return { tried, title: null };
}
/** Pull a random book off the library shelf (a random Wikipedia article). */
export async function randomArticle() {
  const s = await getJSON("https://en.wikipedia.org/api/rest_v1/page/random/summary");
  if (!s?.extract) return null;
  return { title: s.title, url: s.content_urls?.desktop?.page, extract: s.extract.slice(0, 2500) };
}

// ---------------------------------------------------------------- the sky (real astronomy)
export function moonPhase(date = new Date()) {
  const synodic = 29.530588853;
  const knownNew = Date.UTC(2000, 0, 6, 18, 14) / 864e5;
  let age = (date.getTime() / 864e5 - knownNew) % synodic;
  if (age < 0) age += synodic;
  const lit = Math.round((1 - Math.cos((2 * Math.PI * age) / synodic)) * 50);
  const names = ["new moon", "waxing crescent", "first quarter", "waxing gibbous", "full moon", "waning gibbous", "last quarter", "waning crescent"];
  return { age: +age.toFixed(1), lit, name: names[Math.floor(((age / synodic) * 8 + 0.5)) % 8] };
}

// ---------------------------------------------------------------- little games with real outcomes
const FISH = [["old boot", 6], ["minnow", 30], ["sardine", 22], ["goldfish", 12], ["pufferfish", 8], ["glowing jellyfish", 5], ["swordfish", 3], ["legendary noodle eel", 1], ["nothing (the fish laughed at him)", 13]];
export function weighted(list) {
  const total = list.reduce((s, [, w]) => s + w, 0);
  let r = Math.random() * total;
  for (const [name, w] of list) if ((r -= w) <= 0) return name;
  return list[0][0];
}
export const catchFish = () => weighted(FISH);
export const forage = () => weighted([["chanterelle", 30], ["puffball", 20], ["glowcap", 10], ["suspicious purple mushroom", 8], ["giant porcini", 6], ["a very nice stick", 26]]);
export const harvest = () => weighted([["carrot", 30], ["radish", 25], ["potato", 20], ["pumpkin", 8], ["enormous carrot", 5], ["tomato", 12]]);
export function arcadeScore(skill) { return Math.round((800 + Math.random() * 4000) * (1 + 0.15 * skill)); }
