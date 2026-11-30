#!/usr/bin/env node
// Finds out why his live thinking is slower than the benchmark. Reproduces live
// conditions step by step on GitHub's machine and measures each one:
//   A. his real prompt, cold, with only his main brain loaded
//   B. the same system part with a slightly different situation (does the cache work?)
//   C. after his memory search + fast brain are loaded too (do they slow him down?)
//   D. C again with a different situation
// Usage: node brain/diag.mjs <main-model> <fast-model>
import fs from "node:fs";
import { ollamaStream, ollamaJSON } from "./ollama.mjs";

const OLLAMA = process.env.OLLAMA_HOST || "http://127.0.0.1:11434";
const { system, user, schema } = JSON.parse(fs.readFileSync(process.env.PROMPT_OUT || "/tmp/zibble-prompt.json", "utf8"));
const [MAIN, FAST] = process.argv.slice(2);
const opts = { num_ctx: 8192, temperature: 0.8, num_predict: 400 };

async function plan(label, model, userText) {
  const t = Date.now(); let last = {};
  for await (const j of ollamaStream(OLLAMA, "/api/chat", { model, messages: [{ role: "system", content: system }, { role: "user", content: userText }], format: schema, stream: true, think: false, options: opts })) {
    if (j.error) throw new Error(j.error);
    if (j.done) last = j;
  }
  const r = {
    label, model, totalS: +((Date.now() - t) / 1000).toFixed(1),
    tokensRead: last.prompt_eval_count, readTokS: last.prompt_eval_duration ? +(last.prompt_eval_count / (last.prompt_eval_duration / 1e9)).toFixed(1) : null,
    tokensOut: last.eval_count, writeTokS: last.eval_duration ? +(last.eval_count / (last.eval_duration / 1e9)).toFixed(1) : null,
    loadS: +((last.load_duration || 0) / 1e9).toFixed(1),
  };
  console.log(JSON.stringify(r));
  return r;
}
const ps = async () => { try { const r = await fetch(`${OLLAMA}/api/ps`).then((x) => x.json()); console.log("loaded:", r.models.map((m) => `${m.name} ${(m.size / 1e9).toFixed(1)}GB ctx ${m.context_length ?? "?"}`).join(" | ")); } catch {} };
const mem = () => { try { const m = fs.readFileSync("/proc/meminfo", "utf8"); const g = (k) => +(m.match(new RegExp(`${k}:\\s+(\\d+)`))[1] / 1048576).toFixed(1); console.log(`RAM: free ${g("MemFree")}GB, available ${g("MemAvailable")}GB, cached ${g("Cached")}GB, swap used ${(g("SwapTotal") - g("SwapFree")).toFixed(1)}GB`); } catch {} };

const variant = (n) => user.replace(/\(This is thought #\d+\.\)/, `(This is thought #${1000 + n}.)`) + `\n(variation ${n})`;

for (const model of [MAIN, "qwen2.5:7b"].filter((m, i, a) => m && a.indexOf(m) === i)) {
  console.log(`\n===== ${model} =====`);
  mem();
  await plan("A cold, alone", model, user);
  await plan("B same system, new situation", model, variant(1));
  await plan("B2 exact same prompt again", model, variant(1));
  await ps(); mem();
  if (FAST) {
    await ollamaJSON(OLLAMA, "/api/embed", { model: "nomic-embed-text", input: ["search_query: snacks"] }).catch((e) => console.log("embed failed", e.message));
    for await (const j of ollamaStream(OLLAMA, "/api/chat", { model: FAST, messages: [{ role: "user", content: "Say hi as a capybara in one sentence." }], stream: true, think: false, options: { num_ctx: 8192 } })) { if (j.done) break; }
    await ps(); mem();
    await plan("C with all 3 brains loaded", model, variant(2));
    await plan("D all loaded, new situation", model, variant(3));
  }
  // unload everything before the next model
  for (const m of [model, FAST, "nomic-embed-text"].filter(Boolean)) await fetch(`${OLLAMA}/api/generate`, { method: "POST", body: JSON.stringify({ model: m, keep_alive: 0 }) }).catch(() => {});
}
