// Zibble's debug console: everything about him, as it really is.
// - LIVE: is his brain running on GitHub right now (GitHub's public API), your
//   browser's real render stats, and what he's doing.
// - LAST THOUGHT: the full trace his brain wrote: what he saw, what he decided,
//   every brain call with token counts and speed, and proof of every activity.
// - MACHINE: the GitHub computer he thinks on (CPU, cores, RAM, load, GPU).
// - KNOWLEDGE / STATS / HISTORY: what he's learned (with sources), his stuff, past thoughts.
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtMs = (ms) => (ms == null ? '?' : ms < 1000 ? `${ms} ms` : ms < 60000 ? `${(ms / 1000).toFixed(1)} s` : `${Math.floor(ms / 60000)}m ${Math.round((ms % 60000) / 1000)}s`);
const ago = (iso) => { if (!iso) return 'never'; const s = Math.round((Date.now() - new Date(iso)) / 1000); return s < 60 ? `${s}s ago` : s < 3600 ? `${Math.round(s / 60)} min ago` : s < 86400 ? `${(s / 3600).toFixed(1)} h ago` : `${Math.round(s / 86400)} days ago`; };
const kv = (rows) => `<table class="kv">${rows.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${v}</td></tr>`).join('')}</table>`;
const bar = (v, max = 100, color = '#7dff9b') => `<span class="mbar"><span style="width:${Math.max(0, Math.min(100, (v / max) * 100))}%;background:${color}"></span></span>`;

const D = { state: null, trace: null, telemetry: { runs: [] }, knowledge: { facts: [], reads: [] }, mind: null, gh: null, ghErr: null, ghRate: null };
let open = false, tab = 'live';

async function getJSON(f) { const r = await fetch(`data/${f}?t=${Date.now()}`); if (!r.ok) throw new Error(f); return r.json(); }
async function loadData() {
  const [state, trace, telemetry, knowledge, mind, world, town] = await Promise.all(['state.json', 'trace.json', 'telemetry.json', 'knowledge.json', 'mind.json', 'world.json', 'town.json'].map((f) => getJSON(f).catch(() => null)));
  Object.assign(D, { state: state || D.state, trace: trace || D.trace, telemetry: telemetry || D.telemetry, knowledge: knowledge || D.knowledge, mind: mind || D.mind, world: world || D.world, town: town || D.town });
}

// Is his brain running on GitHub right now? (public API, no login; ~60 requests/hour per visitor)
async function loadGitHub() {
  const repo = D.state?.repo;
  if (!repo) { D.ghErr = 'not connected to GitHub yet'; return; }
  try {
    const r = await fetch(`https://api.github.com/repos/${repo}/actions/workflows/brain.yml/runs?per_page=5`);
    D.ghRate = r.headers.get('x-ratelimit-remaining');
    if (!r.ok) { D.ghErr = r.status === 403 ? 'GitHub says: too many checks from your network this hour. Live status pauses for a bit.' : `GitHub API ${r.status}`; return; }
    const runs = (await r.json()).workflow_runs || [];
    const active = runs.find((x) => x.status === 'in_progress' || x.status === 'queued');
    let steps = null;
    if (active) {
      const j = await fetch(`https://api.github.com/repos/${repo}/actions/runs/${active.id}/jobs`);
      if (j.ok) steps = (await j.json()).jobs?.[0]?.steps || null;
    }
    D.gh = { runs, active, steps, checked: new Date().toISOString() };
    D.ghErr = null;
  } catch (e) { D.ghErr = `couldn't reach GitHub (${e.message})`; }
}

// ---------------------------------------------------------------- real-time render stats from your browser
const perf = { fps: 0, frameMs: 0, frames: 0, last: performance.now(), gpu: null };
(function tick() {
  perf.frames++;
  const now = performance.now();
  if (now - perf.last >= 1000) { perf.fps = Math.round((perf.frames * 1000) / (now - perf.last)); perf.frameMs = +((now - perf.last) / perf.frames).toFixed(1); perf.frames = 0; perf.last = now; if (open && tab === 'live') renderLiveBits(); }
  requestAnimationFrame(tick);
})();
function viewerGPU() {
  if (perf.gpu) return perf.gpu;
  try {
    const gl = window.wobbleton?.renderer?.getContext();
    const ext = gl?.getExtension('WEBGL_debug_renderer_info');
    perf.gpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl?.getParameter(gl.RENDERER) || 'unknown';
  } catch { perf.gpu = 'unknown'; }
  return perf.gpu;
}
function renderLiveBits() {
  const el = $('#dbgLive'); if (!el) return;
  const r = window.wobbleton?.renderer;
  const info = r?.info;
  const mem = performance.memory;
  el.innerHTML = kv([
    ['FPS', `${perf.fps} ${bar(perf.fps, 60)}`],
    ['frame time', `${perf.frameMs} ms`],
    ['draw calls / frame', info?.render?.calls ?? '?'],
    ['triangles / frame', (info?.render?.triangles ?? 0).toLocaleString()],
    ['3D objects in memory', `${info?.memory?.geometries ?? '?'} geometries, ${info?.memory?.textures ?? '?'} textures`],
    ['JS memory', mem ? `${(mem.usedJSHeapSize / 1e6).toFixed(0)} MB of ${(mem.jsHeapSizeLimit / 1e6).toFixed(0)} MB` : 'not reported by this browser'],
    ['your GPU (draws the world)', esc(viewerGPU())],
    ['your CPU threads', navigator.hardwareConcurrency || '?'],
  ]);
  const z = window.wobbleton?.z;
  const zl = $('#dbgZibbleNow');
  if (z && zl) zl.innerHTML = kv([
    ['position', `x ${z.pos.x.toFixed(1)}, z ${z.pos.z.toFixed(1)}${z.pos.y > 0.1 ? `, flying ${z.pos.y.toFixed(1)}` : ''}`],
    ['animation', `${esc(z.activity)} at ${esc(z.place)}${z.spooked > 0 ? ' (SPOOKED by a ghost)' : ''}`],
  ]);
}

// ---------------------------------------------------------------- panels
function liveTab() {
  const s = D.state, gh = D.gh;
  let status;
  if (D.ghErr && !gh) status = `<div class="warn">${esc(D.ghErr)}</div>`;
  else if (gh?.active) {
    const started = gh.active.run_started_at || gh.active.created_at;
    const cur = gh.steps?.find((x) => x.status === 'in_progress');
    const next = s?.nextThinkAt ? new Date(s.nextThinkAt) : null;
    status = `<div class="big think">🟢 AWAKE ON GITHUB <span class="blink">●</span></div>
      <div>this session has been running ${fmtMs(Date.now() - new Date(started))}${cur ? ` · step: <b>${esc(cur.name)}</b>` : ''}</div>
      <div>last thought finished ${ago(s?.lastTick)} · ${s?.onBreak && next > Date.now() ? `on a ${Math.max(1, Math.round((next - Date.now()) / 60000))}-min break (his choice)` : next > Date.now() ? 'busy doing what he decided' : 'thinking'}</div>
      ${gh.steps ? `<div class="steps">${gh.steps.filter((x) => !/^(Set up job|Complete job|Post )/.test(x.name)).map((x) => `<span class="st ${x.status === 'completed' ? (x.conclusion === 'success' ? 'ok' : x.conclusion === 'skipped' ? 'skip' : 'bad') : x.status === 'in_progress' ? 'now' : 'wait'}">${esc(x.name)}</span>`).join('')}</div>` : ''}
      <div class="dim">He stays awake in sessions of ~5½ hours that hand over to the next. His saves reach this page every few minutes.</div>`;
  } else {
    const next = s?.nextThinkAt ? new Date(s.nextThinkAt) : null;
    const lastRun = gh?.runs?.[0];
    status = `<div class="big idle">💤 brain idle</div>
      <div>last thought ${ago(s?.lastTick)}${next ? ` · he chose to think again ${next > Date.now() ? `in ${Math.round((next - Date.now()) / 60000)} min` : 'any minute now'} (${next.toLocaleTimeString()})` : ''}</div>
      ${lastRun ? `<div class="dim">last GitHub run: ${esc(lastRun.event)}, ${esc(lastRun.conclusion || lastRun.status)}, ${ago(lastRun.updated_at)}</div>` : ''}`;
  }
  const needs = s?.needs || {};
  return `<h3>His brain (on GitHub)</h3>${status}${D.ghRate ? `<div class="dim">GitHub checks left this hour from your network: ${esc(D.ghRate)}</div>` : ''}
    <h3>Right now in Wobbleton</h3>
    ${kv([
      ['thought', `“${esc(s?.thought)}”`],
      ['inner monologue', (s?.monologue || []).slice(0, 4).map((m, i) => `${i ? '<span class="dim">' : ''}${esc(m.text)}${m.focus ? ` <i>→ next: ${esc(m.focus)}</i>` : ''}${i ? '</span>' : ''}`).join('<br><br>') || 'none yet'],
      ['feeling', `${esc(s?.feeling?.words)} (mood ${s?.feeling?.mood ?? '?'})`],
      ['plan', (s?.schedule || []).map((x) => `${new Date(x.at) <= Date.now() ? '▶' : '·'} ${esc(x.activity)} @ ${esc(x.place)} (${new Date(x.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`).join('<br>') || esc(s?.activity)],
      ['health', `${s?.health ?? '?'} ${bar(s?.health ?? 0, 100, (s?.health ?? 0) < 40 ? '#ff6b6b' : '#ff7eb6')}${s?.danger?.length ? ` <span class="warn">DANGER: ${esc(s.danger.join(', '))}</span>` : ''}`],
      ['coins', `🪙 ${s?.coins ?? 0}${s?.faints ? ` (has fainted ${s.faints}×)` : ''}`],
      ['weather (real)', s?.weather ? `${s.weather.temp}°C (feels ${s.weather.feels}°C), ${esc(s.weather.desc)}, wind ${s.weather.wind} km/h in ${esc(s.weather.city)} <span class="dim">(${ago(s.weather.at)})</span>` : 'not checked yet'],
      ...Object.entries(needs).map(([k, v]) => [k, `${v} ${bar(v, 100, v < 30 ? '#ff6b6b' : '#7dff9b')}`]),
      ['wants', (s?.wants || []).map((w) => esc(w.text)).join('<br>') || 'nothing yet'],
      ["today's plan", (s?.dayPlan?.items || []).map((i) => `${i.done ? '✅' : '⬜'} ${esc(i.text)}`).join('<br>') || 'not planned yet'],
      ['quests', (s?.quests || []).map((q) => `${q.done ? '🏆' : '🗺️'} <b>${esc(q.name)}</b> ${q.steps.filter((x) => x.done).length}/${q.steps.length}<br><span class="dim">${q.steps.map((x) => `${x.done ? '✓' : '·'} ${esc(x.text)}`).join('<br>')}</span>`).join('<br>') || 'none yet'],
      ['second thoughts', (s?.secondThoughts || []).map(esc).join('<br>') || 'none'],
    ])}
    <div id="dbgZibbleNow"></div>
    <h3>Your browser (real time)</h3><div id="dbgLive"></div>`;
}

function traceTab() {
  const t = D.trace;
  if (!t) return '<p>No thought recorded yet. It appears after his next thought on GitHub.</p>';
  const llm = (t.llm || []).map((l) => `<tr><td>${esc(l.purpose)}</td><td>${fmtMs(l.ms)}</td><td>${l.tokensIn}</td><td>${l.tokensOut}</td><td>${l.readTokPerSec ?? '?'}</td><td>${l.writeTokPerSec ?? '?'}</td></tr>`).join('');
  const steps = (t.steps || []).map((s) => `<div class="step k-${esc(s.kind)}"><span class="ms">+${fmtMs(s.ms)}</span> <span class="kind">${esc(s.kind)}</span> ${esc(s.text)}${s.data ? `<details><summary>data</summary><pre>${esc(typeof s.data === 'string' ? s.data : JSON.stringify(s.data, null, 2))}</pre></details>` : ''}</div>`).join('');
  const proofs = (t.proofs || []).map((p) => `<div class="proof"><span class="badge ${p.kind}">${p.kind === 'real' ? 'REAL' : 'IN-WORLD'}</span> <b>${esc(p.activity)}</b>: ${linkify(esc(p.text))}</div>`).join('');
  return `<div>${esc(new Date(t.at).toLocaleString())} · took ${fmtMs(t.totalMs)} · brain: ${esc(t.brain)}</div>
    <h3>Proof of what he actually did</h3>${proofs || '<p>none</p>'}
    <p class="dim">REAL = touched the real internet or real files (articles, drawings, websites, the real moon). IN-WORLD = changed real state inside Wobbleton (his bucket of fish, high scores, the bell counter).</p>
    <h3>Brain calls</h3><table class="grid"><tr><th>what</th><th>time</th><th>tokens read</th><th>tokens written</th><th>read tok/s</th><th>write tok/s</th></tr>${llm || '<tr><td colspan=6>none (autopilot)</td></tr>'}</table>
    <h3>Step by step</h3><div class="steplist">${steps}</div>
    ${t.recall ? `<h3>What came to mind (memory search by ${esc(t.recall.method)})</h3>${(t.recall.hits || []).map((h) => `<div class="fact">💭 ${esc(h)}</div>`).join('') || '<p>nothing</p>'}` : ''}
    <details><summary><b>What he saw</b> (the exact situation his brain was given)</summary><pre>${esc(t.seen || '(not recorded)')}</pre></details>
    <details><summary><b>His raw plan</b> (exactly what his brain answered)</summary><pre>${esc(JSON.stringify(t.plan || null, null, 2))}</pre></details>
    ${(t.llm || []).slice(1).map((l) => `<details><summary><b>Raw answer:</b> ${esc(l.purpose)}</summary><pre>${esc(l.response)}</pre></details>`).join('')}`;
}
const linkify = (s) => s.replace(/(https:\/\/[^\s)]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');

function machineTab() {
  const t = D.trace, sys = t?.system;
  if (!sys) return '<p>No machine data yet.</p>';
  const ramUsed = sys.ramTotalGB - (sys.ramFreeGBEnd ?? sys.ramFreeGB);
  return `<p>Zibble's brain runs on a real computer that GitHub lends him for each thought. These numbers are from his last thought.</p>
    ${kv([
      ['computer', esc(sys.runner)],
      ['operating system', esc(sys.os)],
      ['CPU', esc(sys.cpu)],
      ['CPU cores', sys.cores],
      ['GPU', esc(sys.gpu)],
      ['RAM', `${ramUsed.toFixed(1)} GB used of ${sys.ramTotalGB} GB ${bar(ramUsed, sys.ramTotalGB)}`],
      ['brain size in memory', sys.brainRamGB != null ? `${sys.brainRamGB} GB${sys.brainOnGpuGB ? ` (${sys.brainOnGpuGB} GB on GPU)` : ' (all on CPU)'}` : '?'],
      ['CPU load (1/5/15 min) before', (sys.load || []).join(' / ')],
      ['CPU load (1/5/15 min) after', (sys.loadEnd || []).join(' / ')],
      ['load per core after', sys.loadEnd ? `${((sys.loadEnd[0] / sys.cores) * 100).toFixed(0)}% ${bar(sys.loadEnd[0], sys.cores, '#ffd166')}` : '?'],
      ['body CPU time (not counting brain)', `${sys.cpuSecondsUsedByBody ?? '?'} s`],
      ['Node.js', esc(sys.node)],
      ['whole thought took', fmtMs(t.totalMs)],
      ['time spent thinking', fmtMs((t.llm || []).reduce((s, l) => s + l.ms, 0))],
    ])}`;
}

function knowledgeTab() {
  const k = D.knowledge || {}, s = D.state || {};
  const facts = (k.facts || []).slice().reverse().map((f) => `<div class="fact">• ${esc(f.fact)} <a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.title)}</a> <span class="dim">${ago(f.at)}</span></div>`).join('');
  const reads = (k.reads || []).slice(0, 30).map((r) => `<div>📖 <a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.title)}</a> <span class="dim">via ${esc(r.via)}, ${ago(r.at)}</span></div>`).join('');
  return `<h3>Curious about next</h3>${(s.curiosities || []).map((c) => `<div>❓ ${esc(c)}</div>`).join('') || '<p>nothing yet</p>'}
    <h3>Facts he learned (${(k.facts || []).length})</h3>${facts || '<p>none yet</p>'}
    <h3>Articles he actually read (${(k.reads || []).length})</h3>${reads || '<p>none yet</p>'}
    <h3>Lessons & goals (his nightly self-training)</h3><pre>${esc(D.mind?.notes?.lessons || '(no reflection yet)')}\n\n${esc(D.mind?.notes?.goals || '')}</pre>
    <h3>Training examples he picked</h3>${(D.mind?.examples || []).map((e) => `<div>⭐ ${esc(e.activity)}: ${esc(e.why)} <span class="dim">(${esc(e.situation)})</span></div>`).join('') || '<p>none yet</p>'}`;
}

function statsTab() {
  const s = D.state || {}, inv = s.inventory || {};
  const lvl = (n) => Math.min(10, Math.floor(Math.log2((n || 0) + 1)));
  const bags = Object.entries(inv).filter(([, v]) => v && typeof v === 'object').map(([k, v]) => [k.replaceAll('_', ' '), Object.entries(v).map(([n, c]) => `${c}× ${esc(n)}`).join(', ')]);
  const nums = Object.entries(inv).filter(([, v]) => typeof v === 'number').map(([k, v]) => [k.replaceAll('_', ' '), v.toLocaleString()]);
  const skills = Object.entries(s.practice || {}).sort((a, b) => b[1] - a[1]).map(([k, n]) => [k.replaceAll('_', ' '), `lvl ${lvl(n)} (${n}× practised)`]);
  const g = s.github;
  const ghHtml = g ? `${kv([['account', `<a href="https://github.com/${esc(g.login)}" target="_blank" rel="noopener">github.com/${esc(g.login)}</a>`], ['bio', esc(g.bio || '(empty)')], ['checked', ago(g.checked)]])}
    ${(g.repos || []).map((r) => `<div>📦 <a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.name)}</a>${r.homepage ? ` · <a href="${esc(r.homepage)}" target="_blank" rel="noopener">website</a>` : ''} <span class="dim">${esc(r.description || '')} · updated ${ago(r.updated)}</span></div>`).join('')}` : '<p>Not connected yet (needs the ZIBBLE_GITHUB_TOKEN secret).</p>';
  const plots = D.world?.garden?.plots || [];
  const garden = plots.map((p, i) => !p ? `plot ${i + 1}: empty` : p.dead ? `plot ${i + 1}: ${esc(p.crop)}, WITHERED (not watered)` : `plot ${i + 1}: ${esc(p.crop)} ${Math.round(p.growth * 100)}% ${bar(p.growth * 100)} water ${p.water}%${p.growth >= 1 ? ', RIPE' : ''}`).join('<br>') || 'nothing planted yet';
  const nb = Object.entries(D.town?.neighbours || {}).map(([, n]) => [`${n.name} the ${n.species}`, `friendship ${n.friendship} ${bar(n.friendship + 100, 200, n.friendship < 0 ? '#ff6b6b' : '#7dff9b')}${n.lastLine ? `<br><span class="dim">last said: “${esc(n.lastLine)}”</span>` : ''}${n.memories?.length ? `<br><span class="dim">remembers: ${esc(n.memories.slice(-2).join(' / '))}</span>` : ''}`]);
  const talks = (D.town?.log || []).slice(0, 12).map((l) => `<div class="entry">🗨️ <b>Zibble</b>: “${esc(l.zibble)}”<br>&nbsp;&nbsp;&nbsp;<b>${esc(D.town.neighbours[l.npc]?.name || l.npc)}</b>: “${esc(l.reply)}” <span class="dim">${l.change >= 0 ? '+' : ''}${l.change} · ${ago(l.at)}</span></div>`).join('');
  return `<h3>Survival</h3>${kv([['health', `${s.health ?? '?'} / 100`], ['coins', `🪙 ${s.coins ?? 0}`], ['shifts worked', s.inventory?.shifts_worked || 0], ['fainted', `${s.faints || 0} times`], ['garden', garden]])}
    <h3>Neighbours</h3>${kv(nb)}
    <h3>Conversations</h3>${talks || '<p>He hasn’t talked to anyone yet.</p>'}
    <h3>His GitHub account (he controls it)</h3>${ghHtml}
    <h3>His stuff</h3>${kv([...nums, ...bags]) || '<p>empty</p>'}
    <h3>Skills</h3>${kv(skills)}
    <h3>Yelled into the void</h3>${(s.voidLog || []).slice(0, 10).map((v) => `<div>📢 “${esc(v.text)}” <span class="dim">${ago(v.at)}</span></div>`).join('') || '<p>silence</p>'}
    <h3>Life so far</h3>${kv([['thoughts', s.tick], ['born', s.bornAt ? new Date(s.bornAt).toLocaleString() : '?'], ['nightly reflections', s.reflections || 0], ['wants achieved', (s.wantsDone || []).length], ['visitors met', Object.keys(s.visitors || {}).length]])}`;
}

function historyTab() {
  const runs = (D.telemetry?.runs || []).slice(-40);
  if (!runs.length) return '<p>No history yet.</p>';
  const maxMs = Math.max(...runs.map((r) => r.ms || 0), 1);
  const w = 560, h = 120, bw = w / runs.length;
  const bars = runs.map((r, i) => `<rect x="${i * bw + 1}" y="${h - ((r.ms || 0) / maxMs) * h}" width="${Math.max(1, bw - 2)}" height="${((r.ms || 0) / maxMs) * h}" fill="${r.brain === 'mind' ? '#7dff9b' : '#ffd166'}"><title>${new Date(r.at).toLocaleString()}: ${fmtMs(r.ms)}, ${r.tokPerSec ?? '?'} tok/s</title></rect>`).join('');
  return `<h3>How long each thought took (last ${runs.length})</h3>
    <svg viewBox="0 0 ${w} ${h}" class="chart">${bars}</svg>
    <div class="dim">green = his brain thought; yellow = autopilot. Hover a bar for details.</div>
    <table class="grid"><tr><th>when</th><th>took</th><th>brain calls</th><th>tokens in/out</th><th>tok/s</th><th>CPU load</th><th>did</th><th>real/in-world</th></tr>
    ${runs.slice().reverse().map((r) => `<tr><td>${esc(new Date(r.at).toLocaleString())}</td><td>${fmtMs(r.ms)}</td><td>${r.llmCalls}</td><td>${r.tokensIn}/${r.tokensOut}</td><td>${r.tokPerSec ?? '-'}</td><td>${r.load1}/${r.cores}</td><td>${esc(r.activity)}</td><td>${r.real}/${r.world}</td></tr>`).join('')}</table>`;
}

const TABS = { live: ['Live', liveTab], trace: ['Last thought', traceTab], machine: ['Machine', machineTab], knowledge: ['Knowledge', knowledgeTab], stats: ['Stats', statsTab], history: ['History', historyTab] };
function render() {
  if (!open) return;
  const body = $('#dbgBody');
  const scroll = body.scrollTop;
  $('#dbgTabs').innerHTML = Object.entries(TABS).map(([k, [l]]) => `<button data-t="${k}" class="${k === tab ? 'on' : ''}">${l}</button>`).join('');
  body.innerHTML = TABS[tab][1]();
  body.scrollTop = scroll;
  if (tab === 'live') renderLiveBits();
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('#dbgTabs button');
  if (b) { tab = b.dataset.t; $('#dbgBody').scrollTop = 0; render(); }
});

async function refreshAll() { await loadData(); await loadGitHub(); render(); } // data first: GitHub status needs to know his repo
let dataTimer = null, ghTimer = null;
function setOpen(v) {
  open = v;
  document.body.classList.toggle('debugging', v);
  $('#dbgBtn')?.classList.toggle('on', v);
  clearInterval(dataTimer); clearInterval(ghTimer);
  if (v) {
    refreshAll();
    dataTimer = setInterval(() => loadData().then(render), 30000);
    ghTimer = setInterval(() => { if (!document.hidden) loadGitHub().then(render); }, 70000);
  }
}
$('#dbgBtn').onclick = () => setOpen(!open);
$('#dbgClose').onclick = () => setOpen(false);
addEventListener('keydown', (e) => { if (e.key === '`' && !e.target.closest?.('input,textarea')) setOpen(!open); });
if (new URLSearchParams(location.search).has('debug')) setOpen(true);
