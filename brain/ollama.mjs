// Talking to his brain server (Ollama) without Node's built-in fetch().
//
// fetch() gives up if the server sends nothing back for 5 minutes. A big brain
// on a small CPU can spend longer than that just *reading* a long prompt before
// it writes a single word, so fetch() kept cutting his thoughts off. Plain
// node:http has no such limit; we set our own (generous) overall timeout.
import http from "node:http";

/** POST JSON to the brain server and stream back one parsed JSON object per line. */
export async function* ollamaStream(base, path, body, { timeoutMs = 30 * 60e3 } = {}) {
  const url = new URL(path, base);
  const payload = JSON.stringify(body);
  const res = await new Promise((resolve, reject) => {
    const req = http.request(url, { method: "POST", headers: { "content-type": "application/json", "content-length": Buffer.byteLength(payload) } }, resolve);
    req.setTimeout(timeoutMs, () => req.destroy(new Error(`brain took longer than ${Math.round(timeoutMs / 60e3)} minutes`)));
    req.on("error", reject);
    req.end(payload);
  });
  if (res.statusCode >= 400) {
    let text = "";
    for await (const c of res) text += c;
    const err = new Error(`brain server said ${res.statusCode}: ${text.slice(0, 300)}`);
    err.status = res.statusCode; err.body = text;
    throw err;
  }
  let buf = "";
  for await (const chunk of res) {
    buf += chunk.toString("utf8");
    let i;
    while ((i = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
      if (line) yield JSON.parse(line);
    }
  }
  if (buf.trim()) yield JSON.parse(buf);
}

/** POST JSON and return the single JSON reply (non-streaming endpoints like /api/embed). */
export async function ollamaJSON(base, path, body, opts) {
  let last;
  for await (const j of ollamaStream(base, path, body, opts)) last = j;
  return last;
}
