// Zibble's memory search. Instead of only seeing his latest memories, each
// thought he recalls the memories, facts, conversations and diary moments that
// are most RELEVANT to what he's doing right now.
//
// It uses a small embedding model (default nomic-embed-text) that turns text
// into "meaning vectors"; similar meanings = similar vectors. Vectors are cached
// on the machine for the session (/tmp), so each memory is only embedded once.
// If the embedding model isn't available it falls back to simple word overlap.
import fs from "node:fs";
import { createHash } from "node:crypto";

const STOP = new Set("the a an and or but of to in on at for with is are was were be been it its i you he she they we my me his her their this that these those so as by from about into just very really not no do did have has had will would can could".split(" "));
const words = (t) => String(t).toLowerCase().replace(/[^a-z0-9 ]+/g, " ").split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w));

export function createRecall({ ollama, model = "nomic-embed-text", cacheFile = "/tmp/zibble-embeddings.json", log = () => {} }) {
  let cache = {};
  try { cache = JSON.parse(fs.readFileSync(cacheFile, "utf8")); } catch {}
  let broken = !model;
  const key = (t) => createHash("sha1").update(t).digest("hex").slice(0, 16);

  async function embed(texts, kind) {
    const pre = kind === "query" ? "search_query: " : "search_document: ";
    const todo = [...new Set(texts.filter((t) => !cache[key(pre + t)]))];
    for (let i = 0; i < todo.length; i += 48) {
      const batch = todo.slice(i, i + 48);
      const res = await fetch(`${ollama}/api/embed`, {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ model, input: batch.map((t) => pre + t.slice(0, 1500)) }),
        signal: AbortSignal.timeout(120000),
      });
      if (!res.ok) throw new Error(`embedding server said ${res.status}`);
      const { embeddings } = await res.json();
      batch.forEach((t, j) => (cache[key(pre + t)] = embeddings[j]));
    }
    return texts.map((t) => cache[key(pre + t)]);
  }
  const cos = (a, b) => { let d = 0, na = 0, nb = 0; for (let i = 0; i < a.length; i++) { d += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i]; } return d / (Math.sqrt(na * nb) || 1); };

  return {
    /** items: [{ text, source }]. Returns the k most relevant, best first. */
    async recall(query, items, k = 7) {
      const pool = items.filter((x) => x.text && String(x.text).trim());
      if (!pool.length) return { method: "none", hits: [] };
      if (!broken) {
        try {
          const t = Date.now();
          const [q] = await embed([query], "query");
          const vecs = await embed(pool.map((x) => x.text), "doc");
          const hits = pool.map((x, i) => ({ ...x, score: cos(q, vecs[i]) })).sort((a, b) => b.score - a.score).slice(0, k);
          try { fs.writeFileSync(cacheFile, JSON.stringify(cache)); } catch {}
          log(`recalled ${hits.length} of ${pool.length} memories by meaning in ${Date.now() - t}ms`);
          return { method: "meaning", hits };
        } catch (e) { broken = true; log(`memory search fell back to word matching (${e.message})`); }
      }
      const qw = new Set(words(query));
      const hits = pool.map((x) => ({ ...x, score: words(x.text).filter((w) => qw.has(w)).length })).filter((x) => x.score > 0).sort((a, b) => b.score - a.score).slice(0, k);
      return { method: "words", hits };
    },
  };
}
