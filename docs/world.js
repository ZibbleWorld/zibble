// Wobbleton in 3D. This page only *shows* Zibble: his decisions come from
// brain/tick.mjs (run by GitHub Actions), which writes docs/data/*.json.
// Add ?demo to the URL to make him hop between activities quickly.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const lerp = (a, b, t) => a + (b - a) * t;
const DEMO = new URLSearchParams(location.search).has('demo');

// ------------------------------------------------------------------ places (names match brain/places.mjs)
const PLACES = {
  home:        { pos: [-17, 0, 9],   stand: [-14.5, 0, 12],  label: 'HOME',          acts: ['sleep', 'nap', 'tidy_up'] },
  cafe:        { pos: [16, 0, -9],   stand: [13, 0, -5.5],   label: 'BYTE BITE NET CAFE', acts: ['browse_internet', 'drink_fizzy_soda', 'chat_with_regulars'] },
  studio:      { pos: [-15, 0, -12], stand: [-11.5, 0, -8.5], label: 'SPLAT STUDIO', acts: ['paint', 'build_website', 'doodle'] },
  library:     { pos: [0, 0, -21],   stand: [0, 0, -16.5],   label: 'LIBRARY',       acts: ['read_book', 'study_something'] },
  pond:        { pos: [15, 0, 12],   stand: [15, 0, 12],     label: 'THE POND',      acts: ['swim', 'skip_stones', 'talk_to_ducks'] },
  tower:       { pos: [27, 0, 1],    stand: [27, 9.3, 1],    label: 'WOBBLE TOWER',  acts: ['stargaze', 'yell_into_the_void'] },
  plaza:       { pos: [0, 0, 0],     stand: [2.5, 0, 3],     label: 'PLAZA',         acts: ['dance', 'people_watch', 'juggle'] },
  snack_shack: { pos: [2, 0, 21],    stand: [2, 0, 17],      label: 'SNACK SHACK',   acts: ['eat_snack', 'eat_weird_snack'] },
  gallery:     { pos: [-28, 0, -1],  stand: [-24, 0, 0],     label: 'GALLERY',       acts: ['admire_my_work', 'rearrange_gallery'] },
  clock_tower: { pos: [-7, 0, -9],   stand: [-5, 0, -5.8],   label: 'CLOCK TOWER',   acts: ['check_the_time', 'ring_the_bell'] },
};
// which animation each activity uses
const ANIM = {
  sleep: 'sleep', nap: 'sleep', tidy_up: 'sweep',
  browse_internet: 'type', drink_fizzy_soda: 'eat', chat_with_regulars: 'chat',
  paint: 'paint', build_website: 'type', doodle: 'paint',
  read_book: 'read', study_something: 'read',
  swim: 'swim', skip_stones: 'throw', talk_to_ducks: 'chat',
  stargaze: 'stargaze', yell_into_the_void: 'yell',
  dance: 'dance', people_watch: 'idle', juggle: 'juggle',
  eat_snack: 'eat', eat_weird_snack: 'eat',
  admire_my_work: 'admire', rearrange_gallery: 'sweep',
  check_the_time: 'stargaze', ring_the_bell: 'yell',
};

// ------------------------------------------------------------------ renderer, camera, lights
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
$('#app').appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x9fd8ff, 80, 190);
const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 500);
camera.position.set(0, 34, 52);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI * 0.47;
controls.minDistance = 6;
controls.maxDistance = 120;

const hemi = new THREE.HemisphereLight(0xffffff, 0x3d6b35, 1.3);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 2.2);
sun.position.set(30, 50, 25);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, far: 160 });
scene.add(sun);

// three-tone cartoon shading
const GRAD = new THREE.DataTexture(new Uint8Array([90, 170, 255]), 3, 1, THREE.RedFormat);
GRAD.minFilter = GRAD.magFilter = THREE.NearestFilter;
GRAD.needsUpdate = true;
const toon = (color, extra = {}) => new THREE.MeshToonMaterial({ color, gradientMap: GRAD, ...extra });
const basic = (color) => new THREE.MeshBasicMaterial({ color });
function mesh(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

// ------------------------------------------------------------------ text sprites
function canvasText(lines, { size = 44, color = '#2b2340', bg = 'rgba(255,250,235,.95)', pad = 22, maxW = 0 } = {}) {
  const c = document.createElement('canvas');
  const x = c.getContext('2d');
  const font = `bold ${size}px "Trebuchet MS", sans-serif`;
  x.font = font;
  const w = Math.ceil(Math.max(maxW, ...lines.map((l) => x.measureText(l).width))) + pad * 2;
  const lh = size * 1.25;
  const h = Math.ceil(lines.length * lh + pad * 1.4);
  c.width = w; c.height = h;
  x.font = font;
  x.fillStyle = bg;
  x.beginPath(); x.roundRect(2, 2, w - 4, h - 4, Math.min(28, h / 2)); x.fill();
  x.lineWidth = 4; x.strokeStyle = 'rgba(43,35,64,.25)'; x.stroke();
  x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle';
  lines.forEach((l, i) => x.fillText(l, w / 2, pad * 0.7 + lh * (i + 0.5)));
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return { tex, aspect: w / h };
}
function label(text, height = 1.3) {
  const { tex, aspect } = canvasText([text]);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex }));
  s.scale.set(height * aspect, height, 1);
  return s;
}
function wrap(text, n = 26) {
  const words = String(text).split(/\s+/); const out = []; let cur = '';
  for (const w of words) { if ((cur + ' ' + w).trim().length > n) { if (cur) out.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); }
  if (cur) out.push(cur);
  return out.slice(0, 4);
}

// ------------------------------------------------------------------ the island
const island = new THREE.Mesh(new THREE.CylinderGeometry(38, 34, 4, 72), [toon('#a0764c'), toon('#7fcf5a'), toon('#6b4a2e')]);
island.position.y = -2; island.receiveShadow = true;
scene.add(island);
const water = new THREE.Mesh(new THREE.CircleGeometry(260, 64), toon('#3f9fe0'));
water.rotation.x = -Math.PI / 2; water.position.y = -1.1;
scene.add(water);

const PATH_MAT = toon('#ead7a4');
for (const [k, p] of Object.entries(PLACES)) {
  if (k === 'plaza') continue;
  const [x, , z] = k === 'tower' ? p.pos : p.stand;
  const len = Math.hypot(x, z);
  const path = mesh(new THREE.BoxGeometry(1.8, 0.06, len), PATH_MAT, x / 2, 0.03, z / 2);
  path.rotation.y = Math.atan2(x, z);
  path.castShadow = false;
  scene.add(path);
}

// trees: pines and wacky lollipops
const nearPlace = (x, z) => Math.hypot(x, z) < 10 || Object.values(PLACES).some((p) => Math.hypot(p.pos[0] - x, p.pos[2] - z) < 8 || Math.hypot(p.stand[0] - x, p.stand[2] - z) < 5);
for (let i = 0, made = 0; i < 400 && made < 46; i++) {
  const a = rnd() * Math.PI * 2, r = 8 + rnd() * 27, x = Math.cos(a) * r, z = Math.sin(a) * r;
  if (nearPlace(x, z)) continue;
  made++;
  const t = new THREE.Group();
  if (rnd() < 0.65) {
    t.add(mesh(new THREE.CylinderGeometry(0.25, 0.35, 1.4), toon('#7a4a24'), 0, 0.7, 0));
    t.add(mesh(new THREE.ConeGeometry(1.5, 3.2, 7), toon(rnd() < 0.5 ? '#2f8f4e' : '#3aa35a'), 0, 2.9, 0));
  } else {
    t.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.6), toon('#fff3e0'), 0, 1.3, 0));
    t.add(mesh(new THREE.SphereGeometry(1, 16, 12), toon(['#ff7eb6', '#5ee7df', '#ffd166', '#b388ff'][Math.floor(rnd() * 4)]), 0, 3, 0));
  }
  const s = 0.7 + rnd() * 0.7; t.scale.setScalar(s);
  t.position.set(x, 0, z); t.rotation.y = rnd() * 6;
  scene.add(t);
}

// ------------------------------------------------------------------ buildings
const nightGlow = []; // materials that light up at night
const blinkers = [];
function glowMat(day, night) { const m = basic(day); nightGlow.push({ m, day: new THREE.Color(day), night: new THREE.Color(night) }); return m; }

function buildHome() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(1.9, 2.3, 3.2, 20), toon('#f3e6c8'), 0, 1.6, 0));
  const cap = mesh(new THREE.SphereGeometry(3.4, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), toon('#e63946'), 0, 3, 0);
  cap.scale.y = 0.75; cap.rotation.z = 0.14;
  g.add(cap);
  for (let i = 0; i < 8; i++) {
    const a = i * 0.8 + 0.3, p = 0.35 + (i % 3) * 0.32;
    g.add(mesh(new THREE.SphereGeometry(0.38, 10, 8), toon('#fff'), Math.sin(p) * Math.cos(a) * 3.3, 3 + Math.cos(p) * 3.3 * 0.75 + 0.25 * Math.sin(a), Math.sin(p) * Math.sin(a) * 3.3));
  }
  g.add(mesh(new THREE.BoxGeometry(1.1, 1.9, 0.3), toon('#7a4a24'), 0, 0.95, 2.05));
  const win = mesh(new THREE.CircleGeometry(0.42, 16), glowMat('#bfe4ff', '#ffd76a'), 1.25, 2.2, 1.75);
  win.rotation.y = 0.6; g.add(win);
  ['#ff7eb6', '#5ee7df', '#ffd166'].forEach((c, i) => { const s = mesh(new THREE.CapsuleGeometry(0.18, 0.6, 4, 8), toon(c), -1.8 + i * 0.35, 0.18, 2.6 + i * 0.2); s.rotation.z = Math.PI / 2; s.rotation.y = i; g.add(s); });
  return g;
}
function buildCafe() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(6.4, 3.8, 4.8), toon('#7b4bd1'), 0, 1.9, 0));
  g.add(mesh(new THREE.BoxGeometry(7, 0.45, 5.4), toon('#4a2a8a'), 0, 4, 0));
  g.add(mesh(new THREE.BoxGeometry(1.2, 2.1, 0.2), toon('#2b1a52'), -1.8, 1.05, 2.45));
  g.add(mesh(new THREE.PlaneGeometry(2.6, 1.4), glowMat('#5ef2ff', '#7ffcff'), 1.3, 2.1, 2.42));
  const sign = canvasText(['BYTE BITE'], { size: 64, color: '#ff4fd8', bg: 'rgba(30,10,60,.95)' });
  const sm = new THREE.Mesh(new THREE.PlaneGeometry(1.6 * sign.aspect, 1.6), new THREE.MeshBasicMaterial({ map: sign.tex }));
  sm.position.set(0, 5.2, 0.5); g.add(sm);
  const dish = mesh(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 3), toon('#dcdcdc', { side: THREE.DoubleSide }), 2.2, 4.4, -1.4);
  dish.rotation.x = -0.9; g.add(dish);
  g.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 3), toon('#999'), -2.4, 5.7, -1.5));
  const blink = mesh(new THREE.SphereGeometry(0.2, 8, 6), basic('#ff3b3b'), -2.4, 7.25, -1.5);
  blinkers.push(blink); g.add(blink);
  return g;
}
function buildStudio() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(5.6, 3.4, 4.6), toon('#ff9f43'), 0, 1.7, 0));
  const roof = mesh(new THREE.ConeGeometry(4.4, 2.4, 4), toon('#e15f41'), 0, 4.6, 0); roof.rotation.y = Math.PI / 4; g.add(roof);
  ['#ff4fd8', '#5ee7df', '#ffd166', '#7b4bd1', '#3aa35a'].forEach((c, i) => {
    const d = mesh(new THREE.CircleGeometry(0.35 + (i % 3) * 0.2, 12), basic(c), -2 + i * 0.95, 1 + ((i * 37) % 5) * 0.4, 2.31);
    d.castShadow = false; g.add(d);
  });
  g.add(mesh(new THREE.BoxGeometry(1.1, 2, 0.2), toon('#7a4a24'), 1.6, 1, 2.35));
  const brush = new THREE.Group();
  brush.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 5.5), toon('#c98b52'), 0, 2.75, 0));
  brush.add(mesh(new THREE.ConeGeometry(0.45, 1.3, 10), toon('#ff4fd8'), 0, 6, 0));
  brush.position.set(3.4, 0, 1.2); brush.rotation.z = -0.35; g.add(brush);
  return g;
}
function buildLibrary() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(6.4, 4.2, 4.6), toon('#3d7dd8'), 0, 2.1, 0));
  g.add(mesh(new THREE.BoxGeometry(7, 0.5, 5.2), toon('#2a5aa0'), 0, 4.45, 0));
  for (const x of [-2.4, -0.8, 0.8, 2.4]) g.add(mesh(new THREE.CylinderGeometry(0.25, 0.25, 4), toon('#f3e6c8'), x, 2, 2.6));
  ['#e63946', '#ffd166', '#3aa35a', '#ff7eb6', '#7b4bd1'].forEach((c, i) => {
    const b = mesh(new THREE.BoxGeometry(2.2, 0.55, 1.6), toon(c), 4.6, 0.28 + i * 0.55, 1);
    b.rotation.y = i * 0.35; g.add(b);
  });
  return g;
}
function buildTower() {
  const g = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const r = 1.4 - i * 0.07;
    const seg = mesh(new THREE.CylinderGeometry(r - 0.05, r, 1.5, 12), toon(i % 2 ? '#c8a27c' : '#a77b52'), Math.sin(i * 1.7) * 0.2, 0.75 + i * 1.5, Math.cos(i * 2.3) * 0.15);
    seg.rotation.z = Math.sin(i) * 0.05; g.add(seg);
  }
  g.add(mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.35, 20), toon('#7a4a24'), 0, 9.15, 0));
  const rail = mesh(new THREE.TorusGeometry(2.1, 0.07, 6, 30), toon('#5a3a1c'), 0, 9.9, 0); rail.rotation.x = Math.PI / 2; g.add(rail);
  g.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 3), toon('#555'), 1.6, 10.8, -1));
  const flag = mesh(new THREE.PlaneGeometry(1.4, 0.8), toon('#ff4fd8', { side: THREE.DoubleSide }), 2.3, 11.9, -1);
  flag.userData.flag = true; g.add(flag);
  return g;
}
const ducks = [];
function buildPond() {
  const g = new THREE.Group();
  const w = mesh(new THREE.CircleGeometry(5.6, 40), toon('#55c1f2'), 0, 0.04, 0); w.rotation.x = -Math.PI / 2; w.castShadow = false; g.add(w);
  const rim = mesh(new THREE.TorusGeometry(5.6, 0.35, 8, 40), toon('#b9b3a3'), 0, 0.05, 0); rim.rotation.x = Math.PI / 2; g.add(rim);
  for (let i = 0; i < 3; i++) {
    const d = new THREE.Group();
    d.add(mesh(new THREE.SphereGeometry(0.45, 12, 10), toon('#ffe066'), 0, 0.3, 0));
    d.add(mesh(new THREE.SphereGeometry(0.28, 12, 10), toon('#ffe066'), 0, 0.75, 0.32));
    const beak = mesh(new THREE.ConeGeometry(0.12, 0.35, 8), toon('#ff9f1c'), 0, 0.72, 0.68); beak.rotation.x = Math.PI / 2; d.add(beak);
    d.children[0].scale.set(1, 0.8, 1.3);
    g.add(d); ducks.push({ d, r: 2.4 + i * 0.9, sp: 0.25 + i * 0.12, ph: i * 2 });
  }
  return g;
}
function buildPlaza() {
  const g = new THREE.Group();
  const stone = mesh(new THREE.CylinderGeometry(6.5, 6.5, 0.12, 40), toon('#ddd5c6'), 0, 0.06, 0); stone.castShadow = false; g.add(stone);
  g.add(mesh(new THREE.BoxGeometry(1.8, 1.4, 1.8), toon('#bfb6a6'), 0, 0.7, 0));
  // the famous Statue of a Sock
  const sock = new THREE.Group();
  sock.add(mesh(new THREE.CylinderGeometry(0.6, 0.6, 2.6, 16), toon('#f1f1f1'), 0, 1.3, 0));
  for (let i = 0; i < 3; i++) sock.add(mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.25, 16), toon(['#e63946', '#3d7dd8', '#3aa35a'][i]), 0, 1.6 + i * 0.4, 0));
  const foot = mesh(new THREE.CapsuleGeometry(0.6, 1, 6, 12), toon('#f1f1f1'), 0, 0.1, 0.6); foot.rotation.x = Math.PI / 2; sock.add(foot);
  sock.position.y = 1.4; sock.rotation.y = 0.6; g.add(sock);
  return g;
}
function buildSnack() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(4.4, 2.8, 3.6), toon('#ffd166'), 0, 1.4, 0));
  g.add(mesh(new THREE.BoxGeometry(4.8, 0.3, 4), toon('#e15f41'), 0, 2.95, 0));
  g.add(mesh(new THREE.BoxGeometry(3, 0.25, 0.9), toon('#c98b52'), 0, 1.2, 2.1));
  const donut = mesh(new THREE.TorusGeometry(1.3, 0.55, 14, 28), toon('#ff7eb6'), 0, 4.6, 0); donut.userData.spin = true; g.add(donut);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const s = mesh(new THREE.BoxGeometry(0.08, 0.08, 0.3), basic(['#fff', '#5ee7df', '#ffd166'][i % 3]), Math.cos(a) * 1.3, Math.sin(a) * 1.3, 0.5);
    s.rotation.z = a * 3; donut.add(s);
  }
  return g;
}
const frames = [];
function buildGallery() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(8, 4, 3.2), toon('#f7f3ee'), 0, 2, 0));
  g.add(mesh(new THREE.BoxGeometry(8.6, 0.4, 3.8), toon('#2b2340'), 0, 4.2, 0));
  for (let i = 0; i < 3; i++) {
    const x = -2.6 + i * 2.6;
    g.add(mesh(new THREE.BoxGeometry(2.1, 2.1, 0.15), toon('#c98b52'), x, 2.2, 1.65));
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.8), basic('#ffffff'));
    pic.position.set(x, 2.2, 1.74); g.add(pic); frames.push(pic);
  }
  return g;
}

// The clock tower: four real clock faces showing Wobbleton time, and a bell that rings on the hour.
const clockHands = [];
let bell = null;
function buildClockTower() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(3.2, 9, 3.2), toon('#d9c3a0'), 0, 4.5, 0));
  g.add(mesh(new THREE.BoxGeometry(3.6, 0.4, 3.6), toon('#8a6a48'), 0, 9.1, 0));
  // belfry posts + roof
  for (const [x, zz] of [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]]) g.add(mesh(new THREE.BoxGeometry(0.3, 2.2, 0.3), toon('#8a6a48'), x, 10.4, zz));
  const roof = mesh(new THREE.ConeGeometry(2.9, 2.6, 4), toon('#3d7dd8'), 0, 12.8, 0); roof.rotation.y = Math.PI / 4; g.add(roof);
  g.add(mesh(new THREE.SphereGeometry(0.25, 10, 8), toon('#ffd166'), 0, 14.2, 0));
  bell = new THREE.Group(); bell.position.set(0, 11.2, 0);
  const b = mesh(new THREE.CylinderGeometry(0.35, 0.8, 1.1, 16, 1, true), toon('#f1c40f', { side: THREE.DoubleSide }), 0, -0.6, 0); bell.add(b);
  g.add(bell);
  g.add(mesh(new THREE.BoxGeometry(1.1, 2, 0.2), toon('#6b4a2e'), 0, 1, 1.65));
  // dial texture
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#fffaf0'; x.beginPath(); x.arc(128, 128, 124, 0, Math.PI * 2); x.fill();
  x.lineWidth = 10; x.strokeStyle = '#2b2340'; x.stroke();
  x.fillStyle = '#2b2340'; x.font = 'bold 34px "Trebuchet MS", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  for (let i = 1; i <= 12; i++) { const a = (i / 12) * Math.PI * 2; x.fillText(String(i), 128 + Math.sin(a) * 92, 128 - Math.cos(a) * 92); }
  const dialTex = new THREE.CanvasTexture(c); dialTex.colorSpace = THREE.SRGBColorSpace;
  for (let i = 0; i < 4; i++) {
    const face = new THREE.Group(); face.rotation.y = (i * Math.PI) / 2;
    const dial = new THREE.Mesh(new THREE.CircleGeometry(1.3, 32), new THREE.MeshBasicMaterial({ map: dialTex }));
    dial.position.set(0, 7, 1.62); face.add(dial);
    const mk = (len, w, color) => { const pivot = new THREE.Group(); pivot.position.set(0, 7, 1.66); const hnd = new THREE.Mesh(new THREE.BoxGeometry(w, len, 0.04), basic(color)); hnd.position.y = len / 2 - 0.08; pivot.add(hnd); face.add(pivot); return pivot; };
    const hour = mk(0.75, 0.12, '#2b2340'), minute = mk(1.1, 0.08, '#2b2340'), second = mk(1.15, 0.03, '#e63946');
    face.add(new THREE.Mesh(new THREE.CircleGeometry(0.09, 12), basic('#e63946')).translateY(7).translateZ(1.7));
    clockHands.push({ hour, minute, second });
    g.add(face);
  }
  return g;
}

const BUILDERS = { clock_tower: buildClockTower, home: buildHome, cafe: buildCafe, studio: buildStudio, library: buildLibrary, tower: buildTower, pond: buildPond, plaza: buildPlaza, snack_shack: buildSnack, gallery: buildGallery };
const animated = [];
for (const [k, p] of Object.entries(PLACES)) {
  const b = BUILDERS[k]();
  b.position.set(...p.pos);
  if (k !== 'pond' && k !== 'plaza' && k !== 'tower') b.lookAt(0, 0, 0); // fronts face the plaza
  scene.add(b);
  b.traverse((o) => { if (o.userData.flag || o.userData.spin) animated.push(o); });
  const top = { home: 6.2, cafe: 7, studio: 7, library: 5.8, tower: 13.4, pond: 2.4, plaza: 6.5, snack_shack: 6.6, gallery: 5.3, clock_tower: 15.3 }[k];
  const l = label(p.label, 1.1);
  l.position.set(p.pos[0], top, p.pos[2]);
  scene.add(l);
}

// a few props that live next to Zibble's work spots
const easel = new THREE.Group();
easel.add(mesh(new THREE.BoxGeometry(0.1, 2.4, 0.1), toon('#7a4a24'), -0.5, 1.2, 0));
easel.add(mesh(new THREE.BoxGeometry(0.1, 2.4, 0.1), toon('#7a4a24'), 0.5, 1.2, 0));
easel.add(mesh(new THREE.BoxGeometry(1.5, 1.2, 0.08), toon('#fffaf0'), 0, 1.7, 0.08));
easel.add(mesh(new THREE.CircleGeometry(0.3, 10), basic('#ff4fd8'), -0.2, 1.8, 0.13));
easel.add(mesh(new THREE.CircleGeometry(0.22, 10), basic('#5ee7df'), 0.3, 1.5, 0.13));
easel.position.set(PLACES.studio.stand[0] + 1.6, 0, PLACES.studio.stand[2] + 0.6);
easel.lookAt(PLACES.studio.stand[0], 0, PLACES.studio.stand[2]);
scene.add(easel);

// stars
const starGeo = new THREE.BufferGeometry();
const sp = [];
for (let i = 0; i < 600; i++) { const a = rnd() * Math.PI * 2, b = rnd() * 1.3 + 0.1, r = 220; sp.push(Math.cos(a) * Math.cos(b) * r, Math.sin(b) * r, Math.sin(a) * Math.cos(b) * r); }
starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 1.4, transparent: true, opacity: 0, fog: false });
scene.add(new THREE.Points(starGeo, starMat));

// ------------------------------------------------------------------ places and things Zibble built himself (data/world.json)
const customGroup = new THREE.Group();
scene.add(customGroup);
const BASE_PLACE_IDS = new Set(Object.keys(PLACES));
function buildCustomPlace(p) {
  const g = new THREE.Group();
  const c = new THREE.Color(p.color || '#ff7eb6');
  const main = toon(c), roof = toon(c.clone().multiplyScalar(0.62)), wood = toon('#7a4a24');
  let top = 6;
  switch (p.shape) {
    case 'tower':
      g.add(mesh(new THREE.CylinderGeometry(1.8, 2.1, 7, 14), main, 0, 3.5, 0));
      g.add(mesh(new THREE.ConeGeometry(2.6, 2.6, 14), roof, 0, 8.3, 0));
      g.add(mesh(new THREE.BoxGeometry(1, 1.8, 0.3), wood, 0, 0.9, 2)); top = 10.6; break;
    case 'dome':
      g.add(mesh(new THREE.SphereGeometry(3.4, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), main));
      g.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.8), roof, 0, 4.2, 0));
      g.add(mesh(new THREE.SphereGeometry(0.45, 12, 10), roof, 0, 5.2, 0));
      g.add(mesh(new THREE.BoxGeometry(1.1, 1.9, 0.6), wood, 0, 0.95, 3.1)); top = 6.6; break;
    case 'tent': {
      g.add(mesh(new THREE.ConeGeometry(3.4, 4.6, 8), main, 0, 2.3, 0));
      g.add(mesh(new THREE.ConeGeometry(0.9, 1.9, 3), roof, 0, 0.95, 2.6));
      g.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.4), wood, 0, 5.1, 0));
      top = 6.2; break;
    }
    case 'pyramid': {
      const py = mesh(new THREE.ConeGeometry(3.9, 4.8, 4), main, 0, 2.4, 0); py.rotation.y = Math.PI / 4; g.add(py);
      g.add(mesh(new THREE.BoxGeometry(1, 1.6, 0.4), wood, 0, 0.8, 2.5)); top = 6; break;
    }
    case 'stage': {
      g.add(mesh(new THREE.CylinderGeometry(3.6, 3.6, 0.6, 28), main, 0, 0.3, 0));
      const arch = mesh(new THREE.TorusGeometry(3, 0.28, 8, 28, Math.PI), roof, 0, 0.6, -1.6); g.add(arch);
      [-1.6, 0, 1.6].forEach((x, i) => g.add(mesh(new THREE.SphereGeometry(0.25, 10, 8), basic(['#ffd166', '#5ee7df', '#ff4fd8'][i]), x, 3.6, -1.6)));
      top = 5; break;
    }
    case 'tree_house': {
      g.add(mesh(new THREE.CylinderGeometry(0.6, 0.85, 4.4, 10), wood, 0, 2.2, 0));
      g.add(mesh(new THREE.SphereGeometry(2.8, 14, 12), toon('#3aa35a'), 0, 6.4, -0.6));
      g.add(mesh(new THREE.BoxGeometry(3.2, 2.2, 2.8), main, 0, 5.4, 0.8));
      const r = mesh(new THREE.ConeGeometry(2.7, 1.6, 4), roof, 0, 7.3, 0.8); r.rotation.y = Math.PI / 4; g.add(r);
      top = 9.4; break;
    }
    default: { // hut
      g.add(mesh(new THREE.BoxGeometry(4.6, 3, 4), main, 0, 1.5, 0));
      const r = mesh(new THREE.ConeGeometry(3.7, 2.2, 4), roof, 0, 4.1, 0); r.rotation.y = Math.PI / 4; g.add(r);
      g.add(mesh(new THREE.BoxGeometry(1, 1.8, 0.2), wood, 0, 0.9, 2.05)); top = 6.4;
    }
  }
  g.position.set(p.pos[0], 0, p.pos[1]);
  g.lookAt(0, 0, 0);
  const l = label(String(p.name || 'NEW PLACE').toUpperCase(), 1.1);
  l.position.set(p.pos[0], top, p.pos[1]);
  return [g, l];
}
function signBoard(text, color) {
  const { tex, aspect } = canvasText([text || '...'], { size: 48, bg: color });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9 * aspect, 0.9), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
  return m;
}
function buildObject(o) {
  const g = new THREE.Group();
  const c = o.color || '#ff7eb6';
  switch (o.kind) {
    case 'tree': g.add(mesh(new THREE.CylinderGeometry(0.25, 0.35, 1.6), toon('#7a4a24'), 0, 0.8, 0)); g.add(mesh(new THREE.ConeGeometry(1.4, 3, 8), toon(c), 0, 3, 0)); break;
    case 'flower': g.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 1), toon('#3aa35a'), 0, 0.5, 0)); g.add(mesh(new THREE.SphereGeometry(0.35, 10, 8), toon(c), 0, 1.1, 0)); g.add(mesh(new THREE.SphereGeometry(0.15, 8, 6), toon('#ffd166'), 0, 1.1, 0.3)); break;
    case 'lamp': g.add(mesh(new THREE.CylinderGeometry(0.08, 0.1, 3), toon('#2b2340'), 0, 1.5, 0)); g.add(mesh(new THREE.SphereGeometry(0.35, 12, 10), glowMat(c, '#fff3b0'), 0, 3.2, 0)); break;
    case 'rock': { const r = mesh(new THREE.DodecahedronGeometry(0.9), toon(c), 0, 0.5, 0); r.scale.set(1.3, 0.8, 1); g.add(r); break; }
    case 'statue': g.add(mesh(new THREE.BoxGeometry(1.4, 1, 1.4), toon('#bfb6a6'), 0, 0.5, 0)); g.add(mesh(new THREE.CapsuleGeometry(0.45, 1, 6, 12), toon(c), 0, 1.9, 0)); g.add(mesh(new THREE.SphereGeometry(0.25, 10, 8), toon('#ffffff'), -0.18, 2.7, 0.3)); g.add(mesh(new THREE.SphereGeometry(0.16, 10, 8), toon('#ffffff'), 0.22, 2.95, 0.3));
      if (o.label) { const b = signBoard(o.label, 'rgba(255,250,235,.95)'); b.position.set(0, 0.5, 0.72); b.scale.setScalar(0.45); g.add(b); } break;
    case 'sign': { g.add(mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.2), toon('#7a4a24'), 0, 1.1, 0)); const b = signBoard(o.label || 'HELLO', c); b.position.y = 2.1; g.add(b); break; }
    case 'fountain': g.add(mesh(new THREE.CylinderGeometry(1.5, 1.7, 0.6, 20), toon('#ddd5c6'), 0, 0.3, 0)); g.add(mesh(new THREE.CylinderGeometry(1.3, 1.3, 0.1, 20), toon('#55c1f2'), 0, 0.6, 0)); g.add(mesh(new THREE.CylinderGeometry(0.2, 0.3, 1.6), toon(c), 0, 1.2, 0)); break;
    case 'flag': g.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.6), toon('#555'), 0, 1.8, 0)); { const f = mesh(new THREE.PlaneGeometry(1.4, 0.8), toon(c, { side: THREE.DoubleSide }), 0.7, 3.2, 0); f.userData.flag = true; g.add(f); } break;
    case 'mushroom': g.add(mesh(new THREE.CylinderGeometry(0.3, 0.4, 1.2, 10), toon('#f3e6c8'), 0, 0.6, 0)); { const cap = mesh(new THREE.SphereGeometry(0.9, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), toon(c), 0, 1.15, 0); cap.scale.y = 0.7; g.add(cap); } break;
    case 'snowman': g.add(mesh(new THREE.SphereGeometry(0.8, 14, 12), toon('#ffffff'), 0, 0.7, 0)); g.add(mesh(new THREE.SphereGeometry(0.55, 14, 12), toon('#ffffff'), 0, 1.75, 0)); g.add(mesh(new THREE.SphereGeometry(0.4, 14, 12), toon('#ffffff'), 0, 2.5, 0)); { const n = mesh(new THREE.ConeGeometry(0.08, 0.4, 8), toon('#ff9f1c'), 0, 2.5, 0.5); n.rotation.x = Math.PI / 2; g.add(n); } break;
  }
  g.position.set(o.pos[0], 0, o.pos[1]);
  g.rotation.y = Math.atan2(-o.pos[0], -o.pos[1]); // face the plaza
  return g;
}
let worldKey = '';
function syncWorld(w) {
  const key = JSON.stringify(w || {});
  if (key === worldKey) return;
  worldKey = key;
  customGroup.clear();
  for (const k of Object.keys(PLACES)) if (!BASE_PLACE_IDS.has(k)) delete PLACES[k];
  for (const [id, p] of Object.entries(w?.places || {})) {
    if (!Array.isArray(p.pos)) continue;
    const [x, zz] = p.pos, len = Math.hypot(x, zz) || 1;
    PLACES[id] = { pos: [x, 0, zz], stand: [x - (x / len) * 4.4, 0, zz - (zz / len) * 4.4], label: p.name, acts: Object.keys(p.acts || {}), custom: true };
    for (const [a, anim] of Object.entries(p.anims || {})) ANIM[a] = anim;
    customGroup.add(...buildCustomPlace(p));
    const s = PLACES[id].stand, pl = Math.hypot(s[0], s[2]);
    const path = mesh(new THREE.BoxGeometry(1.8, 0.06, pl), PATH_MAT, s[0] / 2, 0.03, s[2] / 2);
    path.rotation.y = Math.atan2(s[0], s[2]); path.castShadow = false; customGroup.add(path);
  }
  for (const o of w?.objects || []) if (Array.isArray(o.pos)) customGroup.add(buildObject(o));
  customGroup.traverse((o) => { if (o.userData.flag && !animated.includes(o)) animated.push(o); });
}

// ------------------------------------------------------------------ Zibble himself
function makeZibble() {
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  const green = toon('#8be04e'), belly = toon('#d8f7a8'), orange = toon('#ff9f1c'), white = toon('#ffffff'), black = basic('#151515');

  const legs = [-1, 1].map((side) => {
    const hip = new THREE.Group(); hip.position.set(side * 0.33, 0.75, 0);
    hip.add(mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.7, 8), green, 0, -0.35, 0));
    const foot = mesh(new THREE.SphereGeometry(0.3, 14, 10), orange, side * 0.05, -0.68, 0.22); foot.scale.set(1, 0.35, 1.7);
    hip.add(foot); body.add(hip); return hip;
  });
  body.add(mesh(new THREE.CapsuleGeometry(0.58, 0.8, 8, 18), green, 0, 1.55, 0));
  const b = mesh(new THREE.SphereGeometry(0.46, 16, 12), belly, 0, 1.42, 0.4); b.scale.set(1, 1.2, 0.5); body.add(b);

  const eyes = [];
  [[-0.26, 0.32, 0.27, 0.06], [0.3, 0.7, 0.17, -0.12]].forEach(([x, stalk, r, lean]) => {
    const g = new THREE.Group(); g.position.set(x, 2.3, 0.1); g.rotation.z = lean;
    g.add(mesh(new THREE.CylinderGeometry(0.055, 0.07, stalk, 8), green, 0, stalk / 2, 0));
    const ball = mesh(new THREE.SphereGeometry(r, 18, 14), white, 0, stalk + r * 0.8, 0.05); g.add(ball);
    const pupil = mesh(new THREE.SphereGeometry(r * 0.42, 12, 10), black, 0, stalk + r * 0.8, 0.05 + r * 0.72);
    g.add(pupil); body.add(g);
    eyes.push({ g, ball, pupil, base: pupil.position.clone(), r });
  });
  const mouth = mesh(new THREE.TorusGeometry(0.24, 0.05, 8, 18, Math.PI), black, 0, 1.9, 0.55); mouth.rotation.z = Math.PI; body.add(mouth);
  [-0.38, 0.38].forEach((x) => { const c = mesh(new THREE.CircleGeometry(0.09, 10), basic('#ff8fb1'), x, 1.83, 0.56); c.castShadow = false; body.add(c); });

  // propeller beanie
  const hat = new THREE.Group(); hat.position.set(0, 2.38, -0.12); hat.rotation.x = -0.25;
  hat.add(mesh(new THREE.SphereGeometry(0.34, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), toon('#e63946')));
  hat.add(mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.32, 6), toon('#ffd166'), 0, 0.45, 0));
  const prop = new THREE.Group(); prop.position.y = 0.62;
  prop.add(mesh(new THREE.BoxGeometry(1.1, 0.03, 0.18), toon('#3d7dd8')));
  prop.add(mesh(new THREE.BoxGeometry(0.18, 0.03, 1.1), toon('#ffd166')));
  hat.add(prop); body.add(hat);

  // noodle arms: shoulder -> elbow -> hand
  const arms = [-1, 1].map((side) => {
    const sh = new THREE.Group(); sh.position.set(side * 0.6, 1.85, 0);
    sh.add(mesh(new THREE.CapsuleGeometry(0.07, 0.42, 4, 8), green, 0, -0.28, 0));
    const el = new THREE.Group(); el.position.y = -0.56; sh.add(el);
    el.add(mesh(new THREE.CapsuleGeometry(0.065, 0.38, 4, 8), green, 0, -0.25, 0));
    el.add(mesh(new THREE.SphereGeometry(0.13, 10, 8), white, 0, -0.52, 0));
    body.add(sh); return { sh, el, side };
  });

  // props he holds
  const book = mesh(new THREE.BoxGeometry(0.7, 0.5, 0.12), toon('#e63946'), 0, 1.35, 0.85); book.rotation.x = -0.6; body.add(book);
  const laptop = new THREE.Group();
  laptop.add(mesh(new THREE.BoxGeometry(0.9, 0.05, 0.6), toon('#cfd3da')));
  const scr = mesh(new THREE.BoxGeometry(0.9, 0.6, 0.04), toon('#cfd3da'), 0, 0.3, -0.3); scr.rotation.x = -0.25; laptop.add(scr);
  const glow = mesh(new THREE.PlaneGeometry(0.8, 0.5), basic('#5ef2ff'), 0, 0.3, -0.27); glow.rotation.x = -0.25; laptop.add(glow);
  laptop.position.set(0, 0.85, 0.95); body.add(laptop);
  const balls = [0, 1, 2].map((i) => { const m = mesh(new THREE.SphereGeometry(0.14, 10, 8), toon(['#ff4fd8', '#ffd166', '#5ee7df'][i])); root.add(m); return m; });
  const snack = mesh(new THREE.TorusGeometry(0.18, 0.08, 8, 14), toon('#ff7eb6')); body.add(snack);

  return { root, body, legs, arms, eyes, mouth, prop, hat, book, laptop, balls, snack };
}
const Z = makeZibble();
scene.add(Z.root);

// thought bubble + sleepy Zs
let bubble = null;
function setBubble(text) {
  if (bubble) { Z.root.remove(bubble); bubble.material.map.dispose(); bubble.material.dispose(); }
  if (!text) { bubble = null; return; }
  const { tex, aspect } = canvasText(wrap(text), { size: 40, bg: 'rgba(255,255,255,.96)' });
  bubble = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false }));
  const h = 0.55 * Math.max(1.2, tex.image.height / 60);
  bubble.scale.set(h * aspect, h, 1);
  bubble.renderOrder = 10;
  Z.root.add(bubble);
}
const zTex = canvasText(['z'], { size: 60, bg: 'rgba(0,0,0,0)', color: '#ffffff' }).tex;
const zs = [0, 1, 2].map((i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: zTex, transparent: true })); s.scale.set(0.6, 0.6, 1); s.visible = false; scene.add(s); return { s, ph: i / 3 }; });

// ------------------------------------------------------------------ Zibble's behaviour in the browser
const z = {
  place: 'home', activity: 'sleep',
  pos: new THREE.Vector3(...PLACES.home.stand),
  off: new THREE.Vector3(), nextWander: 3, heading: 0, blink: 0, nextBlink: 2,
  spooked: 0, jump: 0,
};
Z.root.position.copy(z.pos);

function standOf(place) { return new THREE.Vector3(...(PLACES[place] || PLACES.home).stand); }
function setActivity(place, activity) {
  if (!PLACES[place]) place = 'home';
  if (place !== z.place) z.off.set(0, 0, 0);
  z.place = place; z.activity = activity;
}

const STILL = new Set(['sleep', 'type', 'read', 'swim', 'paint', 'eat', 'stargaze']);
let flyingNow = false;
function update(dt, t) {
  const kind = ANIM[z.activity] || 'idle';
  const dest = standOf(z.place).add(z.off);
  const flat = new THREE.Vector3(dest.x - z.pos.x, 0, dest.z - z.pos.z);
  const dist = flat.length();
  const moving = dist > 0.12;
  if (moving) {
    const step = Math.min(dist, (z.pos.y > 0.2 ? 7 : 4.2) * dt);
    flat.normalize();
    z.pos.x += flat.x * step; z.pos.z += flat.z * step;
    z.heading = Math.atan2(flat.x, flat.z);
  } else if (!STILL.has(kind) && z.place !== 'tower') {
    // potter around a little
    z.nextWander -= dt;
    if (z.nextWander <= 0) { z.nextWander = 4 + Math.random() * 5; const a = Math.random() * Math.PI * 2; z.off.set(Math.cos(a) * 1.6, 0, Math.sin(a) * 1.6); }
  }
  // flying up/down (the tower) with the propeller hat
  const wantY = dist < 0.6 ? dest.y : 0;
  const dy = wantY - z.pos.y;
  flyingNow = Math.abs(dy) > 0.02;
  if (flyingNow) z.pos.y += Math.sign(dy) * Math.min(Math.abs(dy), 4 * dt);
  Z.root.position.copy(z.pos);

  // face where he's going, or something sensible when busy
  let face = z.heading;
  if (!moving) {
    if (kind === 'paint') face = Math.atan2(easel.position.x - z.pos.x, easel.position.z - z.pos.z);
    else if (ghost.on && z.spooked > 0) face = z.heading + Math.sin(t * 1.7) * 1.4; // looking around for the ghost he can't see
    else if (kind === 'chat' || kind === 'idle' || kind === 'admire' || kind === 'dance' || kind === 'juggle' || kind === 'yell') face = ghost.on ? z.heading + Math.sin(t * 0.4) * 0.5 : Math.atan2(camera.position.x - z.pos.x, camera.position.z - z.pos.z);
    else if (z.place !== 'pond' && z.place !== 'tower') { const p = PLACES[z.place].pos; face = Math.atan2(p[0] - z.pos.x, p[2] - z.pos.z); } // face the building
  }
  let d = face - Z.root.rotation.y;
  d = Math.atan2(Math.sin(d), Math.cos(d));
  Z.root.rotation.y += d * Math.min(1, dt * 6);

  pose(kind, t, dt, moving || flyingNow);

  // bubble & Zs
  const sleeping = kind === 'sleep' && !moving;
  if (bubble) bubble.position.set(0, sleeping ? 2.2 : 4.1, 0);
  zs.forEach(({ s, ph }) => {
    s.visible = sleeping;
    if (sleeping) { const p = (t * 0.35 + ph) % 1; s.position.set(z.pos.x + 0.6 + p * 0.8, z.pos.y + 1.2 + p * 2.4, z.pos.z); s.material.opacity = 1 - p; }
  });
}

function pose(kind, t, dt, moving) {
  const { body, legs, arms, eyes, mouth, prop, book, laptop, balls, snack } = Z;
  // reset
  body.position.set(0, 0, 0); body.rotation.set(0, 0, 0); body.scale.set(1, 1, 1);
  legs.forEach((l) => l.rotation.set(0, 0, 0));
  arms.forEach(({ sh, el, side }) => { sh.rotation.set(0, 0, side * (0.3 + Math.sin(t * 2 + side) * 0.05)); el.rotation.set(0, 0, side * 0.2); });
  mouth.scale.set(1, 1, 1);
  book.visible = laptop.visible = snack.visible = false;
  balls.forEach((b) => (b.visible = false));
  let propSpeed = 3, eyesOpen = 1, look = new THREE.Vector2(Math.sin(t * 0.7) * 0.3, Math.sin(t * 0.5) * 0.15);

  if (moving) {
    const w = t * 11;
    legs[0].rotation.x = Math.sin(w) * 0.7; legs[1].rotation.x = -Math.sin(w) * 0.7;
    body.position.y = Math.abs(Math.sin(w)) * 0.14;
    body.rotation.z = Math.sin(w) * 0.06;
    arms.forEach(({ sh, el, side }) => { sh.rotation.x = Math.sin(w + (side > 0 ? 0 : Math.PI)) * 0.8; el.rotation.x = -0.4 - Math.sin(w * 2) * 0.3; });
    propSpeed = z.pos.y > 0.2 || flyingNow ? 45 : 8;
    if (flyingNow) { legs.forEach((l, i) => (l.rotation.x = Math.sin(t * 20 + i * 3) * 0.6)); arms.forEach(({ sh, side }) => (sh.rotation.z = side * 2.4 + Math.sin(t * 25) * 0.3)); }
  } else {
    switch (kind) {
      case 'sleep':
        body.rotation.x = -Math.PI / 2; body.position.set(0, 0.62, -1.1);
        body.scale.y = 1 + Math.sin(t * 1.6) * 0.03; eyesOpen = 0.08; propSpeed = 0.4; break;
      case 'swim':
        body.position.y = -1.25 + Math.sin(t * 2) * 0.08; body.rotation.z = Math.sin(t * 1.3) * 0.1;
        arms.forEach(({ sh, side }) => { sh.rotation.z = side * 1.4; sh.rotation.x = Math.sin(t * 5 + (side > 0 ? 0 : Math.PI)) * 1.1; }); propSpeed = 10; break;
      case 'dance':
        body.rotation.y = t * 3.5; body.position.y = Math.abs(Math.sin(t * 7)) * 0.4;
        arms.forEach(({ sh, el, side }) => { sh.rotation.z = side * (2.3 + Math.sin(t * 9) * 0.5); el.rotation.z = side * Math.sin(t * 12) * 0.8; });
        legs.forEach((l, i) => (l.rotation.z = Math.sin(t * 7 + i * Math.PI) * 0.4)); propSpeed = 30; break;
      case 'juggle':
        arms.forEach(({ sh, el, side }) => { sh.rotation.x = -1.2 + Math.sin(t * 8 + side) * 0.3; el.rotation.x = -0.6; });
        balls.forEach((b, i) => { b.visible = true; const a = t * 5 + (i * Math.PI * 2) / 3; b.position.set(Math.cos(a) * 0.55, 2.4 + Math.sin(a) * 0.9 + 0.3, 0.7); });
        look.set(0, 0.6); propSpeed = 12; break;
      case 'yell':
        body.position.x = Math.sin(t * 40) * 0.04; mouth.scale.set(1.6, 2.2, 1);
        arms.forEach(({ sh, side }) => (sh.rotation.z = side * 2.6)); propSpeed = 40; break;
      case 'type':
        body.position.y = -0.38; legs.forEach((l) => (l.rotation.x = -1.4)); laptop.visible = true;
        arms.forEach(({ sh, el, side }) => { sh.rotation.x = -0.9; sh.rotation.z = side * 0.15; el.rotation.x = -0.6 + Math.sin(t * 22 + side) * 0.12; });
        look.set(0, -0.5); break;
      case 'read':
        body.position.y = -0.38; legs.forEach((l) => (l.rotation.x = -1.4)); book.visible = true;
        arms.forEach(({ sh, el, side }) => { sh.rotation.x = -1; sh.rotation.z = side * 0.1; el.rotation.x = -0.7; });
        look.set(Math.sin(t * 1.5) * 0.4, -0.6); break;
      case 'paint': case 'sweep': {
        const a = arms[1];
        a.sh.rotation.x = -1.3 + Math.sin(t * 3) * 0.5; a.sh.rotation.z = 0.3 + Math.cos(t * 3) * 0.5; a.el.rotation.x = -0.4;
        if (kind === 'sweep') { body.rotation.x = 0.25; a.sh.rotation.x = -0.6 + Math.sin(t * 4) * 0.6; }
        propSpeed = 6; break;
      }
      case 'throw':
        arms[1].sh.rotation.x = -1.5 + Math.sin(t * 2.5) * 1.4; body.rotation.y = Math.sin(t * 2.5) * 0.4; break;
      case 'eat':
        snack.visible = true;
        arms[1].sh.rotation.x = -2.1 + Math.sin(t * 6) * 0.15; arms[1].el.rotation.x = -1.3;
        snack.position.set(0.25, 1.85 + Math.sin(t * 6) * 0.05, 0.75);
        mouth.scale.set(1, 1 + Math.abs(Math.sin(t * 10)) * 1.5, 1); break;
      case 'stargaze':
        body.rotation.x = 0.35; look.set(0, 1); propSpeed = 1.5; break;
      case 'chat':
        mouth.scale.set(1, 0.6 + Math.abs(Math.sin(t * 9)) * 1.4, 1);
        arms[0].sh.rotation.z = -0.6 - Math.abs(Math.sin(t * 2)) * 0.9; body.rotation.y = Math.sin(t * 0.8) * 0.4; break;
      case 'admire':
        arms.forEach(({ sh, el, side }) => { sh.rotation.z = side * 0.9; el.rotation.z = -side * 2.2; });
        body.rotation.z = Math.sin(t * 0.9) * 0.12; propSpeed = 6; break;
      default:
        body.scale.y = 1 + Math.sin(t * 2.4) * 0.025;
    }
  }
  // spooked by a ghost: shiver, eyes darting everywhere (he can't see you, so never AT you)
  if (z.spooked > 0 && kind !== 'sleep') {
    z.spooked -= dt;
    body.position.x += Math.sin(t * 55) * 0.035;
    look = new THREE.Vector2(Math.sin(t * 9.3) * 0.9, Math.cos(t * 6.1) * 0.6);
    propSpeed = 25;
  }
  if (z.jump > 0) { z.jump -= dt; body.position.y += Math.sin((z.jump / 0.6) * Math.PI) * 0.9; propSpeed = 50; }
  prop.rotation.y += propSpeed * dt;

  // blinking googly eyes
  z.nextBlink -= dt;
  if (z.nextBlink <= 0) { z.blink = 0.14; z.nextBlink = 2 + Math.random() * 4; }
  z.blink -= dt;
  const open = z.blink > 0 ? 0.1 : eyesOpen;
  eyes.forEach((e, i) => {
    e.ball.scale.y = open; e.pupil.visible = open > 0.3;
    const jig = moving ? Math.sin(t * 13 + i * 2) * 0.35 : 0;
    e.pupil.position.set(e.base.x + (look.x + jig) * e.r * 0.45, e.base.y + look.y * e.r * 0.45, e.base.z);
    e.g.rotation.x = moving ? Math.sin(t * 11 + i) * 0.12 : Math.sin(t * 1.7 + i) * 0.05;
  });
}

// ------------------------------------------------------------------ day and night (Wobbleton time zone from state.json)
let TZ = 'UTC';
const SKY = [[0, '#0b1033'], [5, '#0b1033'], [6.5, '#f29fb0'], [8, '#7cc8ff'], [17.5, '#7cc8ff'], [19.5, '#ff8f6b'], [21, '#0b1033'], [24, '#0b1033']];
const LIGHT = [[0, 0.15], [5, 0.15], [7.5, 1], [18, 1], [20.5, 0.15], [24, 0.15]];
function hourNow() {
  try {
    const p = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
    return Number(p.find((x) => x.type === 'hour').value) + Number(p.find((x) => x.type === 'minute').value) / 60;
  } catch { return new Date().getHours(); }
}
// exact Wobbleton time (his time zone): hours, minutes, seconds, plus a nice label
function clockParts() {
  const d = new Date();
  try {
    const p = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(d);
    const g = (t) => p.find((x) => x.type === t)?.value;
    const h = Number(g('hour')), m = Number(g('minute')), s = Number(g('second')) + d.getMilliseconds() / 1000;
    return { h, m, s, label: `${g('weekday')} ${g('day')} ${g('month')} · ${g('hour')}:${g('minute')}:${g('second')}` };
  } catch { return { h: d.getHours(), m: d.getMinutes(), s: d.getSeconds(), label: d.toLocaleString() }; }
}
function updateClock(t) {
  const { h, m, s, label } = clockParts();
  const tau = Math.PI * 2;
  for (const c of clockHands) {
    c.hour.rotation.z = -(((h % 12) + m / 60) / 12) * tau;
    c.minute.rotation.z = -((m + s / 60) / 60) * tau;
    c.second.rotation.z = -(Math.floor(s) / 60) * tau;
  }
  if (bell) bell.rotation.z = m === 0 && s < 15 ? Math.sin(t * 6) * 0.5 * (1 - s / 15) : 0; // DONG on the hour
  const el = $('#wclock');
  if (el && el.textContent !== label) el.textContent = `🕰️ Wobbleton time: ${label}`;
}
function sample(keys, h) {
  for (let i = 0; i < keys.length - 1; i++) if (h >= keys[i][0] && h <= keys[i + 1][0]) return [keys[i][1], keys[i + 1][1], (h - keys[i][0]) / (keys[i + 1][0] - keys[i][0] || 1)];
  return [keys[0][1], keys[0][1], 0];
}
const skyColor = new THREE.Color();
function applyTime() {
  const h = hourNow();
  const [a, b, t] = sample(SKY, h);
  skyColor.set(a).lerp(new THREE.Color(b), t);
  scene.background = skyColor; scene.fog.color.copy(skyColor);
  const [la, lb, lt] = sample(LIGHT, h); const light = lerp(la, lb, lt);
  sun.intensity = 2.4 * light; hemi.intensity = 0.45 + 0.9 * light;
  const ang = ((h - 6) / 12) * Math.PI;
  sun.position.set(Math.cos(ang) * 50, Math.max(8, Math.sin(ang) * 55), 25);
  starMat.opacity = Math.max(0, 1 - light * 1.4);
  const night = 1 - light;
  nightGlow.forEach(({ m, day, night: n }) => m.color.copy(day).lerp(n, night));
}

// ------------------------------------------------------------------ data from the brain
const NEED_INFO = [['energy', 'Energy', '#f1c40f'], ['hunger', 'Tummy', '#ff9f1c'], ['fun', 'Fun', '#ff4fd8'], ['social', 'Friends', '#3d7dd8'], ['curiosity', 'Curiosity', '#7b4bd1'], ['creativity', 'Creativity', '#3aa35a']];
$('#bars').innerHTML = NEED_INFO.map(([k, l, c]) => `<div class="bar"><span>${l}</span><div class="track"><div class="fill" id="b-${k}" style="background:${c};width:50%"></div></div><span class="num" id="n-${k}"></span></div>`).join('');
let DATA = { state: null, diary: [], creations: [], memory: { long: [] }, self: null, mind: { notes: {} } };
let tab = 'diary';

async function getJSON(f) { const r = await fetch(`data/${f}?t=${Date.now()}`); if (!r.ok) throw new Error(f); return r.json(); }
async function refresh() {
  const [state, diary, creations, memory, self, mind, world] = await Promise.all(['state.json', 'diary.json', 'creations.json', 'memory.json', 'self.json', 'mind.json', 'world.json'].map((f) => getJSON(f).catch(() => null)));
  DATA = { state: state || DATA.state, diary: diary || DATA.diary, creations: creations || DATA.creations, memory: memory || DATA.memory, self: self || DATA.self, mind: mind || DATA.mind, world: world || DATA.world };
  syncWorld(DATA.world);
  const s = DATA.state;
  if (s) {
    TZ = s.tz || 'UTC';
    if (!DEMO) {
      const changed = s.location !== z.place || s.activity !== z.activity || s.thought !== lastThought;
      setActivity(s.location, s.activity);
      if (!placedOnce) {
        // first load: he's already wherever he is; don't make him walk there from home
        placedOnce = true;
        z.pos.copy(standOf(z.place)); Z.root.position.copy(z.pos);
        if (pendingView) restoreView();
      }
      if (changed && !(ghost.on && ghost.react > 0)) { lastThought = s.thought; setBubble(s.thought); } else if (changed) lastThought = s.thought;
    }
  }
  loadGallery();
  renderPanel();
}
let lastThought = null;
let placedOnce = false;

// Remember your view (camera, follow, ghost mode) across page refreshes.
const VIEW_KEY = 'zibble-view';
let pendingView = null;
try { pendingView = JSON.parse(sessionStorage.getItem(VIEW_KEY)); } catch {}
function saveView() {
  const v = ghost.on
    ? { ghost: true, gx: ghost.pos.x, gz: ghost.pos.z, yaw: ghost.yaw, pitch: ghost.pitch }
    : { ghost: false, follow, cam: camera.position.toArray(), target: controls.target.toArray() };
  try { sessionStorage.setItem(VIEW_KEY, JSON.stringify(v)); } catch {}
}
function restoreView() {
  const v = pendingView; pendingView = null;
  if (!v) return;
  if (v.ghost) {
    setGhost(true);
    ghost.pos.set(v.gx, 0, v.gz); ghost.yaw = v.yaw; ghost.pitch = v.pitch;
    ghost.near = Math.hypot(v.gx - z.pos.x, v.gz - z.pos.z) < 7; // he already knew you were there
  } else if (v.cam && v.target) {
    camera.position.fromArray(v.cam); controls.target.fromArray(v.target); controls.update();
    if (v.follow) { follow = true; $('#follow').classList.add('on'); }
  }
}
addEventListener('beforeunload', saveView);
setInterval(saveView, 2000);

const texLoader = new THREE.TextureLoader();
let galleryKey = '';
function loadGallery() {
  const imgs = DATA.creations.filter((c) => c.type === 'image').slice(0, frames.length);
  const key = imgs.map((c) => c.path + c.at).join('|');
  if (key === galleryKey) return;
  galleryKey = key;
  // SVGs often have no fixed size, so paint each one onto a 512px canvas first.
  imgs.forEach((c, i) => {
    const img = new Image();
    img.onload = () => {
      const cv2 = document.createElement('canvas'); cv2.width = cv2.height = 512;
      const g = cv2.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 512);
      try { g.drawImage(img, 0, 0, 512, 512); } catch { return; }
      const tex = new THREE.CanvasTexture(cv2); tex.colorSpace = THREE.SRGBColorSpace;
      frames[i].material.map?.dispose?.();
      frames[i].material.map = tex; frames[i].material.needsUpdate = true;
    };
    img.src = `${c.path}?t=${encodeURIComponent(c.at || '')}`;
  });
}

function ago(iso) {
  if (!iso) return 'never';
  const m = Math.round((Date.now() - new Date(iso)) / 60000);
  return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`;
}
function renderPanel() {
  const s = DATA.state;
  if (s) {
    const mood = s.feeling?.mood ?? 0;
    $('#face').textContent = mood > 0.6 ? '🤩' : mood > 0.2 ? '😄' : mood > -0.2 ? '🙂' : mood > -0.6 ? '😒' : '😩';
    $('#feel').textContent = s.feeling?.words ? s.feeling.words[0].toUpperCase() + s.feeling.words.slice(1) : '…';
    $('#doing').textContent = `${String(z.activity).replaceAll('_', ' ')} at ${String(z.place).replaceAll('_', ' ')}`;
    $('#thought').textContent = `“${s.thought || '…'}”`;
    const nextAt = s.nextThinkAt ? new Date(s.nextThinkAt).getTime() : s.lastTick && s.intervalMin ? new Date(s.lastTick).getTime() + s.intervalMin * 60000 : null;
    const left = nextAt ? Math.round((nextAt - Date.now()) / 60000) : null;
    const nextTxt = left === null ? '' : left <= 0 ? ' · about to wake up and think' : left < 90 ? ` · he wants to think again in ~${left} min` : ` · he wants to think again in ~${Math.round(left / 60)} h`;
    $('#meta').textContent = `Last thought ${ago(s.lastTick)}${nextTxt}${DEMO ? ' · DEMO MODE' : ''}`;
    for (const [k] of NEED_INFO) { const v = Math.round(s.needs?.[k] ?? 0); $(`#b-${k}`).style.width = v + '%'; $(`#n-${k}`).textContent = v; }
  }
  const body = $('#tabbody');
  if (tab === 'diary') {
    body.innerHTML = DATA.diary.length ? DATA.diary.slice(0, 40).map((e) => `<div class="entry"><b>${esc(e.when || e.at)}</b><br>${esc(e.text)}</div>`).join('') : 'No diary entries yet.';
  } else if (tab === 'made') {
    const imgs = DATA.creations.filter((c) => c.type === 'image'), sites = DATA.creations.filter((c) => c.type === 'site');
    body.innerHTML = (sites.length ? sites.map((c) => `<a class="site" href="${esc(c.path)}" target="_blank" rel="noopener"><span class="tag">website</span><b>${esc(c.title)}</b><br><small>${esc(c.description || '')}</small></a>`).join('') : '<p>No websites yet.</p>')
      + `<div class="thumbs">${imgs.map((c) => `<a href="${esc(c.path)}" target="_blank" rel="noopener"><img src="${esc(c.path)}" alt="${esc(c.title)}" loading="lazy">${esc(c.title)}</a>`).join('')}</div>`;
  } else if (tab === 'mind') {
    const self = DATA.self;
    const grown = self?.grown?.length ? self.grown.slice().reverse().map((g) => `<div class="entry"><span class="tag">${esc(g.part)}</span>${esc(g.line)}<br><small>${esc(g.why || '')}</small></div>`).join('') : '<p>He hasn’t changed himself yet. Give him time.</p>';
    const mem = DATA.memory.long?.length ? DATA.memory.long.slice().reverse().map((m) => `<div class="entry"><span class="tag">${esc(m.kind)}</span>${esc(m.text)}</div>`).join('') : '<p>No long-term memories yet.</p>';
    const recent = (s?.recent || []).slice(0, 10).map((r) => `<div class="entry"><b>${esc(r.when || '')}</b> ${esc(r.did)}${r.why ? ` <small>(${esc(r.why)})</small>` : ''}</div>`).join('');
    const notes = Object.entries(DATA.mind?.notes || {});
    const mindHtml = notes.length ? notes.map(([k, v]) => `<div class="entry"><span class="tag">${esc(k)}</span><div style="white-space:pre-wrap">${esc(v)}</div></div>`).join('') : '<p>No mind files yet.</p>';
    const edits = (DATA.mind?.history || []).slice(0, 5).map((h) => `${esc(h.action)} <b>${esc(h.file)}</b> ${esc(ago(h.at))}`).join('<br>');
    body.innerHTML = `<h2>His mind files (he rewrites these himself)</h2>${mindHtml}${edits ? `<p><small>${edits}</small></p>` : ''}<h2 style="margin-top:12px">How he has changed</h2>${grown}<h2 style="margin-top:12px">What he remembers</h2>${mem}<h2 style="margin-top:12px">Lately</h2>${recent || '<p>Nothing yet.</p>'}`;
  } else if (tab === 'visit' && document.getElementById('askText')?.value) {
    // they're typing a message: don't wipe it on refresh
  } else if (tab === 'visit') {
    const friends = Object.entries(s?.visitors || {}).sort((a, b) => b[1].count - a[1].count).slice(0, 12).map(([n, v]) => `${esc(n)} (${v.count}×)`).join(', ');
    body.innerHTML = `<div class="ask">
      <p>Ask Zibble to do something, or just say hi. Your message wakes him up. He decides for himself whether to do it, how, and when. He's his own noodle.</p>
      <textarea id="askText" maxlength="500" placeholder="Zibble, can you build a trampoline? / Draw me a duck! / What's your favourite snack?"></textarea>
      <p><button id="askGo">Send to Zibble →</button></p>
      <p><small>This opens GitHub with your message ready to send (you need a free GitHub account). He'll reply there.</small></p>
      </div>
      <p><b>Friends he remembers:</b> ${friends || 'nobody yet'}</p>`;
    $('#askGo').onclick = () => {
      const text = $('#askText').value.trim();
      if (!text) { $('#askText').focus(); return; }
      const link = askLink(text);
      if (link) window.open(link, '_blank', 'noopener');
      else alert("Zibble's door isn't connected yet.");
    };
  }
}
document.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => {
  tab = b.dataset.tab;
  document.querySelectorAll('[data-tab]').forEach((x) => x.classList.toggle('on', x === b));
  renderPanel();
}));

// camera buttons
let follow = false;
$('#follow').onclick = () => { follow = !follow; $('#follow').classList.toggle('on', follow); };
$('#overview').onclick = () => { follow = false; $('#follow').classList.remove('on'); camera.position.set(0, 34, 52); controls.target.set(0, 0, 0); };

// ------------------------------------------------------------------ ghost mode: walk around invisibly; Zibble can sense you but not see you
const ghost = { on: false, pos: new THREE.Vector3(), yaw: 0, pitch: -0.08, keys: new Set(), drag: false, stepAcc: 0, foot: 1, near: false, react: 0, quiet: 0, touchWalk: false };
const EYE = 2.3;
const LINES = {
  sense: ['...is someone there?', 'I feel a draft. A WEIRD draft.', 'Hello? Ghost? Are you a nice ghost?', 'The ducks sent you, didn\'t they.', 'My eye stalks are tingling...', 'Who said that? Nobody said that. WHO SAID THAT?'],
  cold: ['EEP! Cold spot!', 'Brrr! You\'re standing in my personal space! I think!', 'Something just walked THROUGH me?!', 'My propeller went all prickly!'],
  sleepy: ['zzz... five more minutes, mysterious draft...', 'mmh... is that you, sock...?', 'zzz... ghosts aren\'t real... zzz'],
  gone: ['...it\'s gone. Or IS it.', 'Phew. Probably just the wind. Wearing shoes.', 'Bye, invisible friend?'],
  boop: ['WHO BOOPED ME?!', 'I have been BOOPED by the AIR!', 'Gah! An invisible finger!', 'Boop received. Sender: unknown. Spooky.'],
  prints: ['Footprints?! But nobody\'s here!', 'Glowy footprints... I\'m NOT scared. (I\'m a little scared.)'],
};
const sensedCount = () => Number(localStorage.getItem('zibble-sensed') || 0);
const yawTo = (x, zz) => Math.atan2(-(x - ghost.pos.x), -(zz - ghost.pos.z));
function react(kind, secs = 4.5) {
  if (ghost.react > 0.8 && kind !== 'boop') return;
  const line = pick(LINES[kind]);
  setBubble(line); ghost.react = secs;
  $('#ghostSays').textContent = `Zibble: “${line}”`;
}
const pick = (a) => a[Math.floor(Math.random() * a.length)];

const prints = [];
const printGeo = new THREE.CircleGeometry(0.2, 12);
function addPrint() {
  const m = new THREE.Mesh(printGeo, new THREE.MeshBasicMaterial({ color: 0xbff4ff, transparent: true, opacity: 0.7, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.scale.set(0.8, 1.5, 1);
  const side = (ghost.foot *= -1) * 0.25;
  m.position.set(ghost.pos.x + Math.cos(ghost.yaw) * side, 0.06, ghost.pos.z - Math.sin(ghost.yaw) * side);
  m.rotation.z = ghost.yaw;
  m.userData.life = 25; scene.add(m); prints.push(m);
  if (prints.length > 60) { const old = prints.shift(); scene.remove(old); old.material.dispose(); }
}

function setGhost(on) {
  if (on === ghost.on) return;
  ghost.on = on;
  document.body.classList.toggle('ghosting', on);
  controls.enabled = !on;
  if (on) {
    follow = false; $('#follow').classList.remove('on');
    const zp = Z.root.position, a = Math.random() * Math.PI * 2;
    ghost.pos.set(zp.x + Math.cos(a) * 13, 0, zp.z + Math.sin(a) * 13);
    clampIsland(ghost.pos);
    ghost.yaw = yawTo(zp.x, zp.z); ghost.pitch = -0.08;
    camera.rotation.order = 'YXZ';
    $('#ghostStat').textContent = sensedCount() ? `Zibble has sensed a ghost ${sensedCount()} time${sensedCount() > 1 ? 's' : ''} (in this browser).` : '';
  } else {
    if (document.pointerLockElement) document.exitPointerLock();
    camera.rotation.order = 'XYZ';
    camera.position.set(0, 34, 52); controls.target.set(0, 0, 0); controls.update();
    if (ghost.react > 0) { ghost.react = 0; setBubble(lastThought); }
  }
}
function clampIsland(p) { const r = Math.hypot(p.x, p.z); if (r > 33) { p.x *= 33 / r; p.z *= 33 / r; } }

function tryBoop() {
  const zp = Z.root.position;
  if (Math.hypot(ghost.pos.x - zp.x, ghost.pos.z - zp.z) > 3.4) return false;
  z.jump = 0.6;
  if ((ANIM[z.activity] || 'idle') === 'sleep') { setBubble('WHA-- who?! ...zzz'); ghost.react = 4; $('#ghostSays').textContent = 'Zibble: “WHA-- who?! ...zzz”'; }
  else react('boop', 4);
  return true;
}

$('#ghostBtn').onclick = () => setGhost(true);
$('#ghostExit').onclick = () => setGhost(false);
addEventListener('keydown', (e) => {
  if (!ghost.on || e.target.closest?.('input,textarea')) return;
  ghost.keys.add(e.code);
  if (e.code === 'KeyE') tryBoop();
  if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
});
addEventListener('keyup', (e) => ghost.keys.delete(e.code));
addEventListener('blur', () => ghost.keys.clear());
const cv = renderer.domElement;
cv.addEventListener('mousedown', () => {
  if (!ghost.on) return;
  if (document.pointerLockElement === cv) { tryBoop(); return; }
  ghost.drag = true;
  try { cv.requestPointerLock(); } catch {}
});
addEventListener('mouseup', () => (ghost.drag = false));
addEventListener('mousemove', (e) => {
  if (!ghost.on || !(document.pointerLockElement === cv || ghost.drag)) return;
  ghost.yaw -= e.movementX * 0.0025;
  ghost.pitch = Math.max(-1.2, Math.min(1.0, ghost.pitch - e.movementY * 0.0025));
});
let lastTouch = null;
cv.addEventListener('touchstart', (e) => { document.body.classList.add('touch'); if (ghost.on) lastTouch = e.touches[0]; }, { passive: true });
cv.addEventListener('touchmove', (e) => {
  if (!ghost.on || !lastTouch) return;
  const t = e.touches[0];
  ghost.yaw -= (t.clientX - lastTouch.clientX) * 0.005;
  ghost.pitch = Math.max(-1.2, Math.min(1.0, ghost.pitch - (t.clientY - lastTouch.clientY) * 0.005));
  lastTouch = t;
}, { passive: true });
cv.addEventListener('touchend', () => { if (ghost.on && lastTouch) tryBoop(); lastTouch = null; });
const wb = $('#walkBtn');
wb.addEventListener('touchstart', (e) => { e.preventDefault(); ghost.touchWalk = true; });
wb.addEventListener('touchend', () => (ghost.touchWalk = false));

function ghostUpdate(dt, t) {
  if (ghost.react > 0) { ghost.react -= dt; if (ghost.react <= 0) { setBubble(lastThought); $('#ghostSays').textContent = ''; } }
  // move
  const k = ghost.keys;
  const fwd = (k.has('KeyW') || k.has('ArrowUp') || ghost.touchWalk ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);
  const side = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
  const speed = k.has('ShiftLeft') || k.has('ShiftRight') ? 11 : 5.5;
  if (fwd || side) {
    const f = new THREE.Vector3(-Math.sin(ghost.yaw), 0, -Math.cos(ghost.yaw));
    const r = new THREE.Vector3(Math.cos(ghost.yaw), 0, -Math.sin(ghost.yaw));
    const move = f.multiplyScalar(fwd).add(r.multiplyScalar(side)).normalize().multiplyScalar(speed * dt);
    ghost.pos.add(move); clampIsland(ghost.pos);
    ghost.stepAcc += move.length();
    if (ghost.stepAcc > 1.3) { ghost.stepAcc = 0; addPrint(); }
  }
  camera.position.set(ghost.pos.x, EYE + Math.sin(t * 1.5) * 0.08, ghost.pos.z); // ghosts bob
  camera.rotation.set(ghost.pitch, ghost.yaw, 0);

  // fade footprints
  for (let i = prints.length - 1; i >= 0; i--) {
    const p = prints[i]; p.userData.life -= dt;
    p.material.opacity = Math.max(0, Math.min(0.7, p.userData.life / 8));
    if (p.userData.life <= 0) { scene.remove(p); p.material.dispose(); prints.splice(i, 1); }
  }

  // does he sense you?
  const zp = Z.root.position;
  const d = Math.hypot(ghost.pos.x - zp.x, ghost.pos.z - zp.z);
  const sleeping = (ANIM[z.activity] || 'idle') === 'sleep';
  if (d < 7) {
    if (!ghost.near) {
      ghost.near = true;
      localStorage.setItem('zibble-sensed', String(sensedCount() + 1));
      react(sleeping ? 'sleepy' : 'sense');
    }
    if (!sleeping) {
      z.spooked = 0.6;
      if (d < 2.6) {
        // a cold spot! shuffle away from it (he can't see you, so he guesses)
        const away = new THREE.Vector3(zp.x - ghost.pos.x, 0, zp.z - ghost.pos.z).normalize().multiplyScalar(2.6);
        const stand = new THREE.Vector3(...(PLACES[z.place] || PLACES.home).stand);
        z.off.copy(new THREE.Vector3(zp.x, 0, zp.z).add(away).sub(stand)).clampLength(0, 3);
        z.off.y = 0;
        z.nextWander = 6;
        react('cold', 3.5);
      }
    }
  } else if (ghost.near && d > 11) {
    ghost.near = false;
    if (!sleeping) react('gone', 4);
  }
  // he notices fresh footprints near him
  ghost.quiet -= dt;
  if (!sleeping && ghost.react <= 0 && ghost.quiet <= 0 && prints.some((p) => p.userData.life > 15 && p.position.distanceTo(zp) < 3)) {
    react('prints', 4); ghost.quiet = 20;
  }
}

// ------------------------------------------------------------------ ask Zibble (opens a pre-filled "knock" on GitHub)
function askLink(text) {
  const repo = DATA.state?.repo;
  if (!repo) return null;
  const q = new URLSearchParams({ template: 'visit.yml', title: `Zibble, ${text.slice(0, 60)}`, message: text });
  return `https://github.com/${repo}/issues/new?${q}`;
}

// demo mode: hop between activities to show off the animations
if (DEMO) {
  const order = Object.entries(PLACES).flatMap(([p, v]) => v.acts.map((a) => [p, a]));
  let i = 0;
  const hop = () => { const [p, a] = order[i++ % order.length]; setActivity(p, a); setBubble(`${a.replaceAll('_', ' ')}!`); renderPanel(); };
  hop(); setInterval(hop, 9000);
}

// ------------------------------------------------------------------ main loop
const clock = new THREE.Clock();
let timeT = 0;
function frame() {
  const dt = Math.min(0.05, clock.getDelta());
  const t = clock.elapsedTime;
  update(dt, t);
  ducks.forEach(({ d, r, sp, ph }) => { const a = t * sp + ph; d.position.set(Math.cos(a) * r, Math.sin(t * 2 + ph) * 0.05, Math.sin(a) * r); d.rotation.y = -a; });
  animated.forEach((o) => { if (o.userData.spin) o.rotation.y += dt * 0.8; if (o.userData.flag) o.rotation.y = Math.sin(t * 3) * 0.3; });
  blinkers.forEach((b) => (b.visible = Math.sin(t * 4) > 0));
  updateClock(t);
  if (ghost.on) ghostUpdate(dt, t);
  else if (follow) {
    const target = Z.root.position.clone().add(new THREE.Vector3(0, 1.5, 0));
    const delta = target.clone().sub(controls.target).multiplyScalar(Math.min(1, dt * 3));
    controls.target.add(delta); camera.position.add(delta);
  }
  timeT += dt;
  if (timeT > 5) { timeT = 0; applyTime(); }
  if (!ghost.on) controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

window.wobbleton = { camera, controls, Z, z, setActivity, setBubble, ghost, setGhost }; // handy in the browser console

applyTime();
refresh();
setInterval(refresh, 60000);
frame();
