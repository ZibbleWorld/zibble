#!/usr/bin/env node
// Benchmarks candidate brains on the machine this runs on, using Zibble's REAL
// planning prompt (saved by `tick.mjs --print-prompt`). For each model it
// measures load time, reading speed, writing speed, total time, and whether the
// answer is a valid plan. Usage: node brain/bench.mjs model1 model2 ...
import fs from "node:fs";

const OLLAMA = process.env.OLLAMA_HOST || "http://127.0.0.1:11434";
const { system, user, schema } = JSON.parse(fs.readFileSync(process.env.PROMPT_OUT || "/tmp/zibble-prompt.json", "utf8"));
const models = process.argv.slice(2);
const results = [];

async function chat(model, messages, format, extra = {}) {
  const t = Date.now();
  const res = await fetch(`${OLLAMA}/api/chat`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ model, messages, format, stream: true, options: { num_ctx: 8192, temperature: 0.8, num_predict: 900 }, ...extra }),
  });
  if (!res.ok) throw new Error(`${res.status} ${(await res.text()).slice(0, 200)}`);
  let content = "", last = {}, buf = "";
  const dec = new TextDecoder();
  for await (const chunk of res.body) {
    buf += dec.decode(chunk, { stream: true });
    let i;
    while ((i = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
      if (!line) continue;
      const j = JSON.parse(line);
      if (j.error) throw new Error(j.error);
      content += j.message?.content || "";
      if (j.done) last = j;
    }
  }
  return { ms: Date.now() - t, content, last };
}

for (const model of models) {
  const r = { model };
  try {
    // warm-up load (measures how long loading takes)
    const warm = await chat(model, [{ role: "user", content: "Say hi in one word." }], undefined, { think: false }).catch(() => chat(model, [{ role: "user", content: "Say hi in one word." }]));
    r.loadS = +((warm.last.load_duration || 0) / 1e9).toFixed(1);
    // the real thing: his actual planning prompt, twice (the second run shows the effect of the prompt cache)
    for (const run of [1, 2]) {
      let out, thinkOff = true;
      try { out = await chat(model, [{ role: "system", content: system }, { role: "user", content: user }], schema, { think: false }); }
      catch (e) { if (!/think/i.test(e.message)) throw e; thinkOff = false; out = await chat(model, [{ role: "system", content: system }, { role: "user", content: user }], schema); }
      const L = out.last;
      let valid = false, plan = null;
      try { plan = JSON.parse(out.content); valid = !!(plan.activity && plan.thought); } catch {}
      r[`run${run}`] = {
        totalS: +(out.ms / 1000).toFixed(1),
        promptTokens: L.prompt_eval_count, readTokS: L.prompt_eval_duration ? +((L.prompt_eval_count / (L.prompt_eval_duration / 1e9))).toFixed(1) : null,
        outTokens: L.eval_count, writeTokS: L.eval_duration ? +((L.eval_count / (L.eval_duration / 1e9))).toFixed(1) : null,
        validPlan: valid, thinkOffAccepted: thinkOff,
        sample: plan ? { activity: plan.activity, thought: plan.thought, monologue: String(plan.inner_monologue || "").slice(0, 220) } : out.content.slice(0, 200),
      };
      console.log(`${model} run ${run}:`, JSON.stringify(r[`run${run}`]));
    }
  } catch (e) { r.error = e.message; console.log(`${model} FAILED: ${e.message}`); }
  results.push(r);
  // unload before the next model so they don't fight for memory
  await fetch(`${OLLAMA}/api/generate`, { method: "POST", body: JSON.stringify({ model, keep_alive: 0 }) }).catch(() => {});
}
fs.writeFileSync("bench-results.json", JSON.stringify(results, null, 2));
console.log("\n=== SUMMARY ===");
for (const r of results) console.log(r.error ? `${r.model}: FAILED ${r.error}` : `${r.model}: load ${r.loadS}s | 1st ${r.run1.totalS}s (read ${r.run1.readTokS}/s, write ${r.run1.writeTokS}/s, valid ${r.run1.validPlan}) | 2nd ${r.run2.totalS}s (read ${r.run2.promptTokens} tok, valid ${r.run2.validPlan})`);
