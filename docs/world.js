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
  home:        { pos: [-17, 0, 9],   stand: [-14.5, 0, 12],  label: 'HOME',          acts: ['nap', 'cook_and_eat', 'tidy_up'] },
  cafe:        { pos: [16, 0, -9],   stand: [13, 0, -5.5],   label: 'BYTE BITE NET CAFE', acts: ['browse_internet', 'drink_fizzy_soda', 'chat_with_regulars'] },
  studio:      { pos: [-15, 0, -12], stand: [-11.5, 0, -8.5], label: 'SPLAT STUDIO', acts: ['paint', 'build_website', 'doodle'] },
  library:     { pos: [0, 0, -21],   stand: [0, 0, -16.5],   label: 'LIBRARY',       acts: ['read_book', 'study_something'] },
  pond:        { pos: [15, 0, 12],   stand: [15, 0, 12],     label: 'THE POND',      acts: ['swim', 'skip_stones', 'talk_to_ducks', 'drink_water'] },
  tower:       { pos: [27, 0, 1],    stand: [27, 9.3, 1],    label: 'WOBBLE TOWER',  acts: ['stargaze', 'yell_into_the_void'] },
  plaza:       { pos: [0, 0, 0],     stand: [2.5, 0, 3],     label: 'PLAZA',         acts: ['dance', 'people_watch', 'juggle', 'use_vending_machine', 'build_something_new'] },
  snack_shack: { pos: [2, 0, 21],    stand: [2, 0, 17],      label: 'SNACK SHACK',   acts: ['eat_snack', 'eat_weird_snack', 'sell_at_market'] },
  gallery:     { pos: [-28, 0, -1],  stand: [-24, 0, 0],     label: 'GALLERY',       acts: ['admire_my_work', 'rearrange_gallery'] },
  store:       { pos: [-9, 0, 22],   stand: [-7.6, 0, 18.1], label: "OLD TOM'S STORE", acts: ['buy_for_town', 'browse_the_shelves'] },
  clock_tower: { pos: [-7, 0, -9],   stand: [-5, 0, -5.8],   label: 'CLOCK TOWER',   acts: ['check_the_time', 'ring_the_bell'] },
  fairground:  { pos: [-20, 0, 34],  stand: [-17.7, 0, 30.1], label: 'FAIRGROUND',   acts: ['ride_ferris_wheel', 'eat_cotton_candy'] },
  garden:      { pos: [-38, 0, 12],  stand: [-33.7, 0, 10.6], label: 'GARDEN',       acts: ['plant_seeds', 'water_plants', 'pick_vegetables'] },
  dock:        { pos: [36, 0, 24],   stand: [32.3, 0, 21.5], label: 'THE DOCK',      acts: ['go_fishing', 'watch_the_sea'] },
  forest:      { pos: [-30, 0, -32], stand: [-26.9, 0, -28.7], label: 'MUSHROOM FOREST', acts: ['forage_mushrooms', 'hug_a_tree'] },
  arcade:      { pos: [30, 0, -26],  stand: [26.6, 0, -23.1], label: 'BLIP BLOP ARCADE', acts: ['play_video_games', 'challenge_the_claw_machine'] },
};
const ISLAND_R = 53;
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
  ride_ferris_wheel: 'dance', eat_cotton_candy: 'eat', water_plants: 'sweep', pick_vegetables: 'sweep',
  go_fishing: 'throw', watch_the_sea: 'stargaze', forage_mushrooms: 'sweep', hug_a_tree: 'admire',
  play_video_games: 'type', challenge_the_claw_machine: 'chat',
  buy_for_town: 'chat', browse_the_shelves: 'admire', build_something_new: 'paint', work_shift_at_cafe: 'chat', work_shift_at_library: 'sweep', work_shift_at_snack_shack: 'sweep',
  cook_and_eat: 'eat', drink_water: 'eat', use_vending_machine: 'chat', sell_at_market: 'chat', plant_seeds: 'sweep',
};

// ------------------------------------------------------------------ renderer, camera, lights
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
$('#app').appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x9fd8ff, 120, 280);
const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 500);
camera.position.set(0, 50, 78);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI * 0.47;
controls.minDistance = 6;
controls.maxDistance = 180;

const hemi = new THREE.HemisphereLight(0xffffff, 0x3d6b35, 1.3);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 2.2);
sun.position.set(30, 50, 25);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -62, right: 62, top: 62, bottom: -62, far: 200 });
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
const island = new THREE.Mesh(new THREE.CylinderGeometry(ISLAND_R + 1, ISLAND_R - 3, 4, 110), [toon('#a0764c'), toon('#7fcf5a'), toon('#6b4a2e')]);
// a sandy beach ring around the edge
const beach = new THREE.Mesh(new THREE.RingGeometry(ISLAND_R - 3, ISLAND_R + 1, 110), toon('#f3dfa6'));
beach.rotation.x = -Math.PI / 2; beach.position.y = 0.02; beach.receiveShadow = true;
scene.add(beach);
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
for (let i = 0, made = 0; i < 900 && made < 110; i++) {
  const a = rnd() * Math.PI * 2, r = 8 + rnd() * (ISLAND_R - 13), x = Math.cos(a) * r, z = Math.sin(a) * r;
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

// ---- Old Tom's General Store
function buildStore() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(6, 3.4, 4.6), toon('#c98b52'), 0, 1.7, 0));
  const roof = mesh(new THREE.CylinderGeometry(0.01, 4.3, 2, 4, 1), toon('#3aa35a'), 0, 4.4, 0); roof.rotation.y = Math.PI / 4; roof.scale.z = 0.8; g.add(roof);
  for (let i = 0; i < 6; i++) g.add(mesh(new THREE.BoxGeometry(1.05, 0.25, 0.9), toon(i % 2 ? '#ffffff' : '#e63946'), -2.6 + i * 1.05, 3.1, 2.65)); // striped awning
  g.add(mesh(new THREE.BoxGeometry(1.2, 2.1, 0.2), toon('#6b4a2e'), 0, 1.05, 2.35));
  for (const x of [-2, 2]) g.add(mesh(new THREE.PlaneGeometry(1.4, 1.1), glowMat('#fff3c4', '#ffd98a'), x, 1.8, 2.32));
  g.add(mesh(new THREE.BoxGeometry(1.4, 0.5, 0.6), toon('#a77b52'), 2.6, 0.25, 3.2)); // crate of goods
  g.add(mesh(new THREE.SphereGeometry(0.2, 8, 6), toon('#ff7eb6'), 2.4, 0.65, 3.2));
  g.add(mesh(new THREE.SphereGeometry(0.2, 8, 6), toon('#ffd166'), 2.8, 0.65, 3.2));
  return g;
}

// ---- vending machines around town (the plaza one is where he buys)
function buildVending(color) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(1.4, 2.6, 1), toon(color), 0, 1.3, 0));
  g.add(mesh(new THREE.PlaneGeometry(0.9, 1.4), glowMat('#cfefff', '#e9fbff'), -0.12, 1.55, 0.51));
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) g.add(mesh(new THREE.BoxGeometry(0.16, 0.22, 0.05), basic(['#e63946', '#ffd166', '#3aa35a', '#ff7eb6', '#3d7dd8'][(r * 3 + c) % 5]), -0.4 + c * 0.28, 1.95 - r * 0.4, 0.53));
  g.add(mesh(new THREE.BoxGeometry(0.25, 0.6, 0.05), toon('#2b2340'), 0.5, 1.5, 0.52));
  g.add(mesh(new THREE.BoxGeometry(1, 0.2, 0.06), toon('#111'), -0.12, 0.45, 0.52));
  return g;
}
for (const [x, z, col] of [[6.5, -4.5, '#e63946'], [20.5, -4, '#3d7dd8'], [31, 27.5, '#3aa35a'], [25.5, -30.5, '#7b4bd1']]) {
  const v = buildVending(col); v.position.set(x, 0, z); v.lookAt(0, 0, 0); scene.add(v);
  const l = label('VENDING', 0.55); l.position.set(x, 3.2, z); scene.add(l);
}

// ---- the outer ring of Wobbleton
const spinners = []; // things that rotate every frame: { obj, speed, axis, keepUpright }
function buildFairground() {
  const g = new THREE.Group();
  // ferris wheel
  for (const x of [-1.2, 1.2]) { const leg = mesh(new THREE.BoxGeometry(0.3, 8, 0.3), toon('#c0c0c8'), x, 3.6, -3); leg.rotation.z = x > 0 ? 0.25 : -0.25; g.add(leg); }
  const wheel = new THREE.Group(); wheel.position.set(0, 7.2, -3);
  const rim = mesh(new THREE.TorusGeometry(4.6, 0.14, 8, 48), toon('#ff4fd8')); wheel.add(rim);
  const cabins = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const spoke = mesh(new THREE.BoxGeometry(0.08, 4.6, 0.08), toon('#ffd166'), Math.cos(a) * 2.3, Math.sin(a) * 2.3, 0); spoke.rotation.z = a - Math.PI / 2; wheel.add(spoke);
    const cab = new THREE.Group(); cab.position.set(Math.cos(a) * 4.6, Math.sin(a) * 4.6, 0.4);
    cab.add(mesh(new THREE.BoxGeometry(0.9, 0.8, 0.9), toon(['#5ee7df', '#ffd166', '#7b4bd1', '#3aa35a'][i % 4]), 0, -0.6, 0));
    wheel.add(cab); cabins.push(cab);
  }
  g.add(wheel);
  spinners.push({ obj: wheel, speed: 0.25, axis: 'z', upright: cabins });
  // striped tent + cotton candy cart
  const tent = mesh(new THREE.ConeGeometry(2.6, 3.4, 10), toon('#e63946'), -5, 1.7, 1); g.add(tent);
  g.add(mesh(new THREE.SphereGeometry(0.3, 10, 8), toon('#ffd166'), -5, 3.5, 1));
  g.add(mesh(new THREE.BoxGeometry(1.8, 1, 1), toon('#5ee7df'), 4.2, 0.9, 1.5));
  g.add(mesh(new THREE.SphereGeometry(0.6, 12, 10), toon('#ffb3d9'), 4.2, 2, 1.5));
  return g;
}
function buildGarden() {
  const g = new THREE.Group();
  // (the crop plots themselves are drawn from his real garden data, in syncWorld)
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; g.add(mesh(new THREE.BoxGeometry(0.15, 1, 0.15), toon('#c98b52'), Math.cos(a) * 5.2, 0.5, Math.sin(a) * 4.4)); }
  // Gerald the scarecrow
  const sc = new THREE.Group(); sc.position.set(3.8, 0, 2.6);
  sc.add(mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.6), toon('#7a4a24'), 0, 1.3, 0));
  const arms = mesh(new THREE.CylinderGeometry(0.07, 0.07, 2), toon('#7a4a24'), 0, 1.9, 0); arms.rotation.z = Math.PI / 2; sc.add(arms);
  sc.add(mesh(new THREE.BoxGeometry(0.9, 0.9, 0.4), toon('#3d7dd8'), 0, 1.7, 0));
  sc.add(mesh(new THREE.SphereGeometry(0.35, 10, 8), toon('#f3dfa6'), 0, 2.55, 0));
  sc.add(mesh(new THREE.ConeGeometry(0.5, 0.5, 10), toon('#c98b52'), 0, 2.95, 0));
  g.add(sc);
  return g;
}
const bobbers = []; // things that bob on water
function buildDock() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(3, 0.3, 16), toon('#a77b52'), 0, 0.3, -6));
  for (let i = 0; i < 6; i++) for (const x of [-1.4, 1.4]) g.add(mesh(new THREE.CylinderGeometry(0.15, 0.15, 2.4), toon('#7a4a24'), x, -0.5, 1 - i * 3));
  g.add(mesh(new THREE.BoxGeometry(2.6, 2.2, 2.4), toon('#3d7dd8'), -3.2, 1.1, 1.5));
  const r = mesh(new THREE.ConeGeometry(2.2, 1.2, 4), toon('#e63946'), -3.2, 2.8, 1.5); r.rotation.y = Math.PI / 4; g.add(r);
  const boat = new THREE.Group(); boat.position.set(3, -0.6, -9);
  const hull = mesh(new THREE.SphereGeometry(1.2, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), toon('#ff9f43', { side: THREE.DoubleSide })); hull.scale.set(1, 0.6, 2); boat.add(hull);
  g.add(boat); bobbers.push(boat);
  return g;
}
function buildForest() {
  const g = new THREE.Group();
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4, r = 3 + (i % 4) * 1.6, x = Math.cos(a) * r, zz = Math.sin(a) * r - 2;
    g.add(mesh(new THREE.CylinderGeometry(0.3, 0.45, 2.6), toon('#5a3a1c'), x, 1.3, zz));
    g.add(mesh(new THREE.ConeGeometry(1.6, 5, 7), toon('#1f6b3a'), x, 4.8, zz));
  }
  [['#e63946', 2.8, -1, 1], ['#7b4bd1', 2.2, 1.8, 0.4], ['#ffd166', 1.6, -2.4, 2.5]].forEach(([c, s, x, zz]) => {
    g.add(mesh(new THREE.CylinderGeometry(0.3 * s, 0.4 * s, 1.6 * s, 10), toon('#f3e6c8'), x, 0.8 * s, zz));
    const cap = mesh(new THREE.SphereGeometry(1.1 * s, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), toon(c), x, 1.5 * s, zz); cap.scale.y = 0.6; g.add(cap);
  });
  for (let i = 0; i < 9; i++) g.add(mesh(new THREE.SphereGeometry(0.18, 8, 6), glowMat('#9be7c4', '#7dffcf'), Math.sin(i * 3) * 4, 0.2, Math.cos(i * 2) * 3));
  return g;
}
function buildArcade() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(7, 4, 5), toon('#2b2340'), 0, 2, 0));
  g.add(mesh(new THREE.BoxGeometry(7.4, 0.4, 5.4), toon('#ff4fd8'), 0, 4.2, 0));
  const sign = canvasText(['ARCADE'], { size: 70, color: '#5ef2ff', bg: 'rgba(20,10,40,.95)' });
  const sm = new THREE.Mesh(new THREE.PlaneGeometry(1.4 * sign.aspect, 1.4), new THREE.MeshBasicMaterial({ map: sign.tex }));
  sm.position.set(0, 5.4, 0.5); g.add(sm);
  g.add(mesh(new THREE.BoxGeometry(1.4, 2.2, 0.2), toon('#111'), 0, 1.1, 2.55));
  for (let i = 0; i < 8; i++) { const b = mesh(new THREE.SphereGeometry(0.15, 8, 6), basic(['#ff4fd8', '#5ef2ff', '#ffd166'][i % 3]), -3.2 + i * 0.9, 3.7, 2.55); blinkers.push(b); g.add(b); }
  const claw = new THREE.Group(); claw.position.set(4.6, 0, 1.6);
  claw.add(mesh(new THREE.BoxGeometry(1.4, 1, 1.4), toon('#ff9f43'), 0, 0.5, 0));
  claw.add(mesh(new THREE.BoxGeometry(1.3, 1.4, 1.3), new THREE.MeshBasicMaterial({ color: '#bfefff', transparent: true, opacity: 0.35 }), 0, 1.7, 0));
  claw.add(mesh(new THREE.SphereGeometry(0.25, 8, 6), toon('#ff7eb6'), 0.2, 1.2, 0.1));
  g.add(claw);
  return g;
}

const BUILDERS = { store: buildStore, fairground: buildFairground, garden: buildGarden, dock: buildDock, forest: buildForest, arcade: buildArcade, clock_tower: buildClockTower, home: buildHome, cafe: buildCafe, studio: buildStudio, library: buildLibrary, tower: buildTower, pond: buildPond, plaza: buildPlaza, snack_shack: buildSnack, gallery: buildGallery };
const animated = [];
for (const [k, p] of Object.entries(PLACES)) {
  const b = BUILDERS[k]();
  b.position.set(...p.pos);
  if (k !== 'pond' && k !== 'plaza' && k !== 'tower') b.lookAt(0, 0, 0); // fronts face the plaza
  scene.add(b);
  b.traverse((o) => { if (o.userData.flag || o.userData.spin) animated.push(o); });
  const top = { home: 6.2, cafe: 7, studio: 7, library: 5.8, tower: 13.4, pond: 2.4, plaza: 6.5, snack_shack: 6.6, gallery: 5.3, clock_tower: 15.3, store: 6.4, fairground: 14, garden: 4.2, dock: 4.4, forest: 9, arcade: 7.6 }[k];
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
// His SVG drawings often have no fixed size, so paint them onto a canvas first.
function svgTexture(src, onTex) {
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas'); c.width = c.height = 512;
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 512, 512);
    try { x.drawImage(img, 0, 0, 512, 512); } catch { return; }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; onTex(tex);
  };
  img.src = src;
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
    case 'painting': {
      // one of his drawings, on an easel
      for (const x of [-0.7, 0.7]) { const leg = mesh(new THREE.BoxGeometry(0.1, 3, 0.1), toon('#7a4a24'), x, 1.4, 0); leg.rotation.z = x > 0 ? -0.08 : 0.08; g.add(leg); }
      g.add(mesh(new THREE.BoxGeometry(2.1, 2.1, 0.1), toon('#c98b52'), 0, 2.2, 0.05));
      const pic = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
      pic.position.set(0, 2.2, 0.12); g.add(pic);
      if (o.image) svgTexture(o.image, (tex) => { pic.material.map = tex; pic.material.needsUpdate = true; });
      if (o.label) { const b = signBoard(o.label, 'rgba(255,250,235,.95)'); b.scale.setScalar(0.35); b.position.set(0, 0.95, 0.12); g.add(b); }
      break;
    }
    case 'bench': {
      const wood = toon('#a0764c');
      g.add(mesh(new THREE.BoxGeometry(2.4, 0.15, 0.7), wood, 0, 0.6, 0));
      g.add(mesh(new THREE.BoxGeometry(2.4, 0.6, 0.12), wood, 0, 1.05, -0.3));
      for (const x of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.12, 0.6, 0.6), toon('#2b2340'), x, 0.3, 0));
      break;
    }
    case 'picnic_table': {
      const wood = toon('#c98b52');
      g.add(mesh(new THREE.BoxGeometry(2.4, 0.15, 1.1), wood, 0, 1, 0));
      for (const z of [-0.95, 0.95]) g.add(mesh(new THREE.BoxGeometry(2.4, 0.12, 0.4), wood, 0, 0.55, z));
      for (const x of [-0.9, 0.9]) { const l = mesh(new THREE.BoxGeometry(0.12, 1, 2.2), wood, x, 0.5, 0); g.add(l); }
      g.add(mesh(new THREE.SphereGeometry(0.15, 8, 6), toon('#e63946'), 0.3, 1.15, 0.1));
      break;
    }
    case 'swing': {
      const frame = toon('#7a4a24');
      for (const x of [-1.2, 1.2]) { const a = mesh(new THREE.CylinderGeometry(0.08, 0.08, 3), frame, x, 1.5, 0); g.add(a); }
      const top = mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.5), frame, 0, 3, 0); top.rotation.z = Math.PI / 2; g.add(top);
      const seat = new THREE.Group(); seat.position.y = 3;
      for (const x of [-0.35, 0.35]) seat.add(mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.2), toon('#ddd'), x, -1.1, 0));
      seat.add(mesh(new THREE.BoxGeometry(0.9, 0.08, 0.4), toon(c), 0, -2.2, 0));
      seat.userData.swing = true; g.add(seat);
      break;
    }
    case 'birdhouse': {
      g.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 2), toon('#7a4a24'), 0, 1, 0));
      g.add(mesh(new THREE.BoxGeometry(0.6, 0.6, 0.6), toon(c), 0, 2.3, 0));
      const r = mesh(new THREE.ConeGeometry(0.55, 0.4, 4), toon('#e63946'), 0, 2.8, 0); r.rotation.y = Math.PI / 4; g.add(r);
      g.add(mesh(new THREE.CircleGeometry(0.1, 10), basic('#111'), 0, 2.35, 0.31));
      break;
    }
    case 'campfire': {
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; g.add(mesh(new THREE.SphereGeometry(0.22, 6, 5), toon('#9aa0a6'), Math.cos(a) * 0.7, 0.12, Math.sin(a) * 0.7)); }
      for (let i = 0; i < 3; i++) { const l = mesh(new THREE.CylinderGeometry(0.07, 0.07, 1), toon('#7a4a24'), 0, 0.15, 0); l.rotation.set(Math.PI / 2, i, 0); g.add(l); }
      const fire = mesh(new THREE.ConeGeometry(0.35, 0.9, 8), glowMat('#ff9f1c', '#ffcc33'), 0, 0.6, 0); fire.userData.flicker = true; g.add(fire);
      break;
    }
    case 'telescope': {
      for (let i = 0; i < 3; i++) { const l = mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.6), toon('#2b2340'), Math.cos(i * 2.1) * 0.3, 0.75, Math.sin(i * 2.1) * 0.3); l.rotation.z = Math.cos(i * 2.1) * 0.3; l.rotation.x = Math.sin(i * 2.1) * 0.3; g.add(l); }
      const tube = mesh(new THREE.CylinderGeometry(0.13, 0.2, 1.4, 12), toon('#c0c0c8'), 0, 1.75, 0.2); tube.rotation.x = -0.9; g.add(tube);
      break;
    }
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
  // his real garden: 6 plots, each showing its actual crop, growth and soil wetness
  const CROP_COLOR = { radish: '#ff5c8a', carrot: '#ff9f1c', tomato: '#e63946', potato: '#c9a36b', corn: '#ffd166', pumpkin: '#ff7b1c' };
  const plots = w?.garden?.plots || [];
  const [gx, , gz] = PLACES.garden.pos;
  for (let i = 0; i < Math.max(6, plots.length); i++) {
    const p = plots[i], x = gx + ((i % 3) - 1) * 2.5, zz = gz + (Math.floor(i / 3) - 0.5) * 2.7;
    const wet = p && !p.dead ? (p.water ?? 0) / 100 : 0;
    const soil = mesh(new THREE.BoxGeometry(2.1, 0.3, 2.1), toon(new THREE.Color('#b08458').lerp(new THREE.Color('#4a2e18'), wet)), x, 0.15, zz);
    customGroup.add(soil);
    if (!p) continue;
    if (p.dead) {
      for (let k = 0; k < 3; k++) { const st = mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.6), toon('#6b5a3a'), x - 0.5 + k * 0.5, 0.55, zz); st.rotation.z = (k - 1) * 0.5; customGroup.add(st); }
      continue;
    }
    const gr = Math.max(0.05, Math.min(1, p.growth || 0));
    for (let k = 0; k < 4; k++) {
      const px = x + (k % 2 ? 0.45 : -0.45), pz = zz + (k < 2 ? 0.45 : -0.45);
      const leaf = mesh(new THREE.ConeGeometry(0.12 + 0.22 * gr, 0.2 + 0.9 * gr, 6), toon(gr >= 1 ? '#3aa35a' : '#5cc96b'), px, 0.3 + 0.45 * gr, pz);
      customGroup.add(leaf);
      if (gr >= 1) { // ripe: show the produce
        const big = p.crop === 'pumpkin';
        if (big && k > 0) continue;
        const fruit = mesh(new THREE.SphereGeometry(big ? 0.7 : 0.2, 12, 10), toon(CROP_COLOR[p.crop] || '#ff9f1c'), big ? x : px + 0.18, big ? 0.9 : 0.45, big ? zz : pz + 0.1);
        if (big) fruit.scale.y = 0.75;
        customGroup.add(fruit);
      }
    }
  }
  customGroup.traverse((o) => { if ((o.userData.flag || o.userData.swing || o.userData.flicker) && !animated.includes(o)) animated.push(o); });
}

// ------------------------------------------------------------------ wildlife and ambient life
let NIGHT = 0; // 0 = day, 1 = night (set by applyTime)
const life = { butterflies: [], birds: [], clouds: [] };
const wingGeo = new THREE.CircleGeometry(0.22, 8);
for (let i = 0; i < 18; i++) {
  const m = new THREE.MeshBasicMaterial({ color: ['#ff7eb6', '#ffd166', '#5ee7df', '#b388ff'][i % 4], side: THREE.DoubleSide });
  const b = new THREE.Group(), L = new THREE.Group(), R = new THREE.Group();
  const lw = new THREE.Mesh(wingGeo, m); lw.position.x = -0.2; L.add(lw);
  const rw = new THREE.Mesh(wingGeo, m); rw.position.x = 0.2; R.add(rw);
  b.add(L, R);
  const home = new THREE.Vector3((rnd() - 0.5) * 80, 0, (rnd() - 0.5) * 80); if (home.length() > 44) home.setLength(20 + rnd() * 20);
  scene.add(b); life.butterflies.push({ b, L, R, home, ph: rnd() * 10, sp: 0.3 + rnd() * 0.5 });
}
for (let i = 0; i < 8; i++) {
  const b = new THREE.Group(), L = new THREE.Group(), R = new THREE.Group();
  const wm = toon('#2b2340');
  const lw = mesh(new THREE.BoxGeometry(1.1, 0.06, 0.35), wm, -0.55, 0, 0); L.add(lw);
  const rw = mesh(new THREE.BoxGeometry(1.1, 0.06, 0.35), wm, 0.55, 0, 0); R.add(rw);
  b.add(L, R, mesh(new THREE.SphereGeometry(0.18, 8, 6), wm));
  scene.add(b); life.birds.push({ b, L, R, r: 28 + rnd() * 30, y: 20 + rnd() * 10, sp: 0.06 + rnd() * 0.05, ph: rnd() * 6 });
}
for (let i = 0; i < 11; i++) {
  const c = new THREE.Group();
  for (let k = 0; k < 5; k++) { const s = mesh(new THREE.SphereGeometry(2.5 + rnd() * 2.5, 12, 10), toon('#ffffff'), k * 2.6 - 5, rnd() * 1.5, (rnd() - 0.5) * 3); s.castShadow = false; c.add(s); }
  c.position.set((rnd() - 0.5) * 240, 70 + rnd() * 16, (rnd() - 0.5) * 200);
  scene.add(c); life.clouds.push(c);
}
// hot air balloon
const balloon = new THREE.Group();
{
  const env = mesh(new THREE.SphereGeometry(3.2, 20, 16), toon('#ff9f43'), 0, 4, 0); env.scale.y = 1.2; balloon.add(env);
  for (let i = 0; i < 4; i++) { const st = mesh(new THREE.TorusGeometry(3.25, 0.12, 6, 30), toon(['#e63946', '#ffd166'][i % 2]), 0, 4, 0); st.rotation.y = (i * Math.PI) / 4; st.scale.y = 1.2; balloon.add(st); }
  balloon.add(mesh(new THREE.BoxGeometry(1.4, 1, 1.4), toon('#a77b52'), 0, -1.2, 0));
  for (const [x, zz] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) balloon.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.4), toon('#5a3a1c'), x, 0.3, zz));
  scene.add(balloon);
}
// the town cat
const cat = new THREE.Group();
{
  const fur = toon('#ff9f43');
  const body = mesh(new THREE.CapsuleGeometry(0.35, 0.8, 6, 10), fur, 0, 0.5, 0); body.rotation.x = Math.PI / 2; cat.add(body);
  cat.add(mesh(new THREE.SphereGeometry(0.33, 12, 10), fur, 0, 0.85, 0.65));
  for (const x of [-0.17, 0.17]) cat.add(mesh(new THREE.ConeGeometry(0.1, 0.22, 6), fur, x, 1.17, 0.65));
  for (const x of [-0.12, 0.12]) cat.add(mesh(new THREE.SphereGeometry(0.05, 6, 6), basic('#111'), x, 0.9, 0.95));
  const tail = mesh(new THREE.CylinderGeometry(0.06, 0.04, 0.9), fur, 0, 0.9, -0.75); tail.rotation.x = -0.6; cat.add(tail);
  cat.userData = { tail, target: new THREE.Vector3(5, 0, 5), sit: 0 };
  cat.position.set(4, 0, 6);
  scene.add(cat);
}
// fireflies near the forest and garden (night only)
const flyGeo = new THREE.BufferGeometry();
{
  const p = [];
  for (const [cx, cz] of [[-30, -32], [-38, 12], [15, 12]]) for (let i = 0; i < 40; i++) p.push(cx + (rnd() - 0.5) * 16, 0.5 + rnd() * 3, cz + (rnd() - 0.5) * 16);
  flyGeo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
}
const flyMat = new THREE.PointsMaterial({ color: 0xf6ff8a, size: 0.35, transparent: true, opacity: 0 });
const flies = new THREE.Points(flyGeo, flyMat); scene.add(flies);
// a fish that jumps out of the sea by the dock
const fish = mesh(new THREE.ConeGeometry(0.25, 0.9, 8), toon('#5ee7df')); fish.rotation.z = Math.PI / 2; scene.add(fish);

function updateLife(dt, t) {
  for (const f of life.butterflies) {
    f.b.visible = NIGHT < 0.5;
    const x = f.home.x + Math.sin(t * f.sp + f.ph) * 5, zz = f.home.z + Math.cos(t * f.sp * 0.8 + f.ph) * 5;
    f.b.position.set(x, 1.4 + Math.sin(t * 1.3 + f.ph) * 0.6, zz);
    f.b.rotation.y = t * f.sp + f.ph;
    const flap = Math.sin(t * 18 + f.ph) * 1.1;
    f.L.rotation.y = flap; f.R.rotation.y = -flap;
  }
  for (const b of life.birds) {
    const a = t * b.sp + b.ph;
    b.b.position.set(Math.cos(a) * b.r, b.y + Math.sin(t * 0.5 + b.ph) * 1.5, Math.sin(a) * b.r);
    b.b.rotation.y = -a;
    const flap = Math.sin(t * 6 + b.ph) * 0.5;
    b.L.rotation.z = flap; b.R.rotation.z = -flap;
  }
  for (const c of life.clouds) { c.position.x += dt * 1.6; if (c.position.x > 130) c.position.x = -130; }
  const ba = t * 0.02;
  balloon.position.set(Math.cos(ba) * 75, 30 + Math.sin(t * 0.3) * 2, Math.sin(ba) * 75);
  // cat wanders, sometimes sits
  const cu = cat.userData;
  if (cu.sit > 0) { cu.sit -= dt; cu.tail.rotation.z = Math.sin(t * 3) * 0.5; }
  else {
    const d = cu.target.clone().sub(cat.position); d.y = 0;
    if (d.length() < 0.3) { cu.sit = Math.random() < 0.5 ? 4 + Math.random() * 8 : 0; const a = Math.random() * Math.PI * 2, r = Math.random() * 40; cu.target.set(Math.cos(a) * r, 0, Math.sin(a) * r); }
    else { d.normalize(); cat.position.addScaledVector(d, Math.min(2.2 * dt, 1)); cat.rotation.y = Math.atan2(d.x, d.z); cat.position.y = Math.abs(Math.sin(t * 12)) * 0.06; cu.tail.rotation.z = Math.sin(t * 6) * 0.3; }
  }
  flyMat.opacity = NIGHT * (0.6 + Math.sin(t * 3) * 0.3);
  flies.rotation.y = Math.sin(t * 0.1) * 0.05;
  // fish jump every ~7 s near the dock
  const ft = (t % 7) / 1.2;
  fish.visible = ft < 1;
  if (ft < 1) fish.position.set(40 + 4, -1 + Math.sin(ft * Math.PI) * 2.5, 33 + 4 * ft);
  // spinning and bobbing things
  for (const s of spinners) { s.obj.rotation[s.axis] += s.speed * dt; for (const u of s.upright || []) u.rotation.z = -s.obj.rotation.z; }
  for (const b of bobbers) { b.position.y = -0.6 + Math.sin(t * 1.5) * 0.12; b.rotation.z = Math.sin(t * 1.1) * 0.06; }
}

// ------------------------------------------------------------------ real weather you can see (from data/state.json -> weather)
let WEATHER = null;
const RAIN_N = 2500;
const rainGeo = new THREE.BufferGeometry();
{
  const p = new Float32Array(RAIN_N * 3);
  for (let i = 0; i < RAIN_N; i++) { p[i * 3] = (rnd() - 0.5) * 120; p[i * 3 + 1] = rnd() * 50; p[i * 3 + 2] = (rnd() - 0.5) * 120; }
  rainGeo.setAttribute('position', new THREE.BufferAttribute(p, 3));
}
const rainMat = new THREE.PointsMaterial({ color: 0xaecbff, size: 0.25, transparent: true, opacity: 0.75, depthWrite: false });
const rain = new THREE.Points(rainGeo, rainMat);
rain.visible = false; scene.add(rain);
let flash = 0;
function weatherGrey() { const k = WEATHER?.kind; return k === 'storm' ? 0.7 : k === 'rain' ? 0.5 : k === 'snow' ? 0.35 : k === 'fog' ? 0.45 : k === 'cloudy' ? 0.3 : k === 'partly cloudy' ? 0.12 : 0; }
function updateWeather(dt) {
  const k = WEATHER?.kind;
  const falling = k === 'rain' || k === 'storm' || k === 'snow';
  rain.visible = falling;
  if (falling) {
    const snow = k === 'snow';
    rainMat.color.set(snow ? 0xffffff : 0xaecbff); rainMat.size = snow ? 0.45 : 0.22;
    const speed = snow ? 4 : k === 'storm' ? 45 : 30, drift = snow ? Math.sin(performance.now() / 900) * 1.5 : (WEATHER?.wind || 0) / 6;
    const a = rainGeo.attributes.position.array;
    for (let i = 0; i < RAIN_N; i++) {
      a[i * 3 + 1] -= speed * dt; a[i * 3] += drift * dt;
      if (a[i * 3 + 1] < 0) { a[i * 3 + 1] = 45 + Math.random() * 5; a[i * 3] = (Math.random() - 0.5) * 120; }
    }
    rainGeo.attributes.position.needsUpdate = true;
    rain.position.set(controls.target.x * 0.5, 0, controls.target.z * 0.5);
  }
  if (k === 'storm') { if (Math.random() < dt * 0.15) flash = 0.25; }
  if (flash > 0) { flash -= dt; hemi.intensity += 3 * Math.max(0, flash); }
}

// ------------------------------------------------------------------ his neighbours, in 3D, with what they last said to him
const npcModels = {};
function npcSpot(place, side = 1) {
  const p = PLACES[place]; const s = new THREE.Vector3(...p.stand), b = new THREE.Vector3(...p.pos);
  const dir = s.clone().sub(b).setY(0).normalize(); const perp = new THREE.Vector3(-dir.z, 0, dir.x);
  return s.add(perp.multiplyScalar(2.6 * side)).setY(0);
}
function buildCapybara() {
  const g = new THREE.Group(), fur = toon('#a0764c');
  const body = mesh(new THREE.CapsuleGeometry(0.55, 0.9, 6, 12), fur, 0, 0.75, 0); body.rotation.x = Math.PI / 2; g.add(body);
  g.add(mesh(new THREE.BoxGeometry(0.7, 0.6, 0.8), fur, 0, 1.05, 0.85));
  for (const x of [-0.22, 0.22]) { g.add(mesh(new THREE.SphereGeometry(0.08, 6, 6), basic('#111'), x, 1.15, 1.26)); g.add(mesh(new THREE.SphereGeometry(0.11, 6, 6), fur, x, 1.4, 0.65)); }
  g.add(mesh(new THREE.BoxGeometry(0.75, 0.6, 0.06), toon('#ffffff'), 0, 0.85, 0.62)); // apron
  return g;
}
function buildOwl() {
  const g = new THREE.Group(), f = toon('#8a7a66');
  g.add(mesh(new THREE.SphereGeometry(0.6, 14, 12), f, 0, 0.8, 0));
  for (const x of [-0.23, 0.23]) { g.add(mesh(new THREE.SphereGeometry(0.2, 10, 8), toon('#ffffff'), x, 1.05, 0.47)); g.add(mesh(new THREE.SphereGeometry(0.09, 8, 6), basic('#111'), x, 1.05, 0.64)); }
  const beak = mesh(new THREE.ConeGeometry(0.08, 0.22, 6), toon('#ffb347'), 0, 0.85, 0.6); beak.rotation.x = Math.PI / 2; g.add(beak);
  g.add(mesh(new THREE.BoxGeometry(0.75, 0.08, 0.75), toon('#2b2340'), 0, 1.45, 0)); // mortarboard
  g.add(mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.15, 10), toon('#2b2340'), 0, 1.37, 0));
  g.add(mesh(new THREE.BoxGeometry(0.4, 0.3, 0.05), toon('#e63946'), 0.45, 0.7, 0.4)); // a book
  return g;
}
function buildToad() {
  const g = new THREE.Group(), skin = toon('#5cc96b');
  const b = mesh(new THREE.SphereGeometry(0.65, 14, 12), skin, 0, 0.6, 0); b.scale.set(1.15, 0.8, 1); g.add(b);
  for (const x of [-0.3, 0.3]) { g.add(mesh(new THREE.SphereGeometry(0.18, 10, 8), skin, x, 1.05, 0.3)); g.add(mesh(new THREE.SphereGeometry(0.09, 8, 6), basic('#111'), x, 1.08, 0.45)); }
  const m = mesh(new THREE.TorusGeometry(0.3, 0.04, 6, 14, Math.PI), basic('#2b2340'), 0, 0.62, 0.62); m.rotation.z = Math.PI; g.add(m);
  g.add(mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.45, 12), toon('#ffffff'), 0, 1.45, 0.05)); // chef hat
  g.add(mesh(new THREE.SphereGeometry(0.36, 12, 10), toon('#ffffff'), 0, 1.72, 0.05));
  return g;
}
function buildTortoise() {
  const g = new THREE.Group();
  const shell = mesh(new THREE.SphereGeometry(0.8, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), toon('#5a7a3a'), 0, 0.35, 0); shell.scale.set(1, 0.85, 1.15); g.add(shell);
  for (let i = 0; i < 5; i++) g.add(mesh(new THREE.CircleGeometry(0.16, 6), toon('#7a9a4a'), Math.cos(i * 1.25) * 0.45, 0.85, Math.sin(i * 1.25) * 0.45).rotateX(-Math.PI / 2));
  g.add(mesh(new THREE.SphereGeometry(0.3, 12, 10), toon('#9bb07a'), 0, 0.55, 1.0));
  for (const x of [-0.12, 0.12]) g.add(mesh(new THREE.SphereGeometry(0.05, 6, 6), basic('#111'), x, 0.64, 1.25));
  g.add(mesh(new THREE.TorusGeometry(0.1, 0.02, 6, 12), toon('#c0c0c8'), -0.12, 0.64, 1.27)); // monocle
  for (const [x, z] of [[-0.55, 0.5], [0.55, 0.5], [-0.55, -0.5], [0.55, -0.5]]) g.add(mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.35), toon('#9bb07a'), x, 0.17, z));
  return g;
}
for (const [id, make, place, side] of [['mabel', buildCapybara, 'cafe', -1], ['hoot', buildOwl, 'library', 1], ['biscuit', buildToad, 'snack_shack', 1], ['tom', buildTortoise, 'store', 1]]) {
  const m = make(); m.position.copy(npcSpot(place, side)); m.lookAt(0, 0, 0); scene.add(m); npcModels[id] = m;
}
// Doris is the duck with the crown; Pip is the town cat; Gerald is the garden scarecrow
if (ducks[0]) { const crown = mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.18, 6, 1, true), toon('#ffd166', { side: THREE.DoubleSide }), 0, 1.0, 0.32); ducks[0].d.add(crown); npcModels.doris = ducks[0].d; }
npcModels.pip = cat;
const npcBubbles = {};
function updateNpcBubbles(town) {
  for (const [id, n] of Object.entries(town?.neighbours || {})) {
    const model = id === 'gerald' ? null : npcModels[id];
    const recent = n.lastLine && n.lastTalk && Date.now() - new Date(n.lastTalk) < 45 * 60e3;
    const key = recent ? n.lastLine : '';
    const old = npcBubbles[id];
    if (old && old.key === key) continue;
    if (old) { scene.remove(old.sprite); old.sprite.material.map.dispose(); old.sprite.material.dispose(); delete npcBubbles[id]; }
    if (!recent) continue;
    const { tex, aspect } = canvasText(wrap(`${n.name}: ${n.lastLine}`, 30), { size: 34, bg: 'rgba(255,250,235,.95)' });
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false }));
    const h = 0.42 * Math.max(1.2, tex.image.height / 60); sp.scale.set(h * aspect, h, 1); sp.renderOrder = 9;
    scene.add(sp);
    npcBubbles[id] = { sprite: sp, key, model, place: n.place };
  }
}
function placeNpcBubbles() {
  for (const b of Object.values(npcBubbles)) {
    if (b.model) { const p = new THREE.Vector3(); b.model.getWorldPosition(p); b.sprite.position.set(p.x, p.y + 3.2, p.z); }
    else { const p = PLACES[b.place]?.pos || [0, 0, 0]; b.sprite.position.set(p[0] + 3.8, 4.6, p[2] + 2.6); }
  }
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
  const w = WEATHER, icon = { clear: '☀️', 'partly cloudy': '⛅', cloudy: '☁️', fog: '🌫️', rain: '🌧️', snow: '❄️', storm: '⛈️' }[w?.kind] || '';
  const text = `🕰️ Wobbleton time: ${label}${w ? `  ·  ${icon} ${w.temp}°C ${w.desc} (real weather, ${w.city})` : ''}`;
  if (el && el.textContent !== text) el.textContent = text;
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
  const grey = weatherGrey();
  if (grey) skyColor.lerp(new THREE.Color(NIGHT > 0.5 ? '#1a1d24' : '#8a96a3'), grey);
  scene.background = skyColor; scene.fog.color.copy(skyColor);
  scene.fog.near = WEATHER?.kind === 'fog' ? 20 : 120; scene.fog.far = WEATHER?.kind === 'fog' ? 110 : 280;
  const [la, lb, lt] = sample(LIGHT, h); const light = lerp(la, lb, lt);
  sun.intensity = 2.4 * light * (1 - weatherGrey() * 0.7); hemi.intensity = 0.45 + 0.9 * light * (1 - weatherGrey() * 0.3);
  const ang = ((h - 6) / 12) * Math.PI;
  sun.position.set(Math.cos(ang) * 50, Math.max(8, Math.sin(ang) * 55), 25);
  starMat.opacity = Math.max(0, 1 - light * 1.4);
  const night = 1 - light;
  NIGHT = night;
  nightGlow.forEach(({ m, day, night: n }) => m.color.copy(day).lerp(n, night));
}

// ------------------------------------------------------------------ data from the brain
const NEED_INFO = [['health', 'Health', '#e63946'], ['energy', 'Energy', '#f1c40f'], ['hunger', 'Tummy', '#ff9f1c'], ['thirst', 'Water', '#4fb3e8'], ['fun', 'Fun', '#ff4fd8'], ['social', 'Friends', '#3d7dd8'], ['curiosity', 'Curiosity', '#7b4bd1'], ['creativity', 'Creativity', '#3aa35a']];
$('#bars').innerHTML = NEED_INFO.map(([k, l, c]) => `<div class="bar"><span>${l}</span><div class="track"><div class="fill" id="b-${k}" style="background:${c};width:50%"></div></div><span class="num" id="n-${k}"></span></div>`).join('');
let DATA = { state: null, diary: [], creations: [], memory: { long: [] }, self: null, mind: { notes: {} } };
let tab = 'diary';

async function getJSON(f) { const r = await fetch(`data/${f}?t=${Date.now()}`); if (!r.ok) throw new Error(f); return r.json(); }
async function refresh() {
  const [state, diary, creations, memory, self, mind, world, town] = await Promise.all(['state.json', 'diary.json', 'creations.json', 'memory.json', 'self.json', 'mind.json', 'world.json', 'town.json'].map((f) => getJSON(f).catch(() => null)));
  DATA = { state: state || DATA.state, diary: diary || DATA.diary, creations: creations || DATA.creations, memory: memory || DATA.memory, self: self || DATA.self, mind: mind || DATA.mind, world: world || DATA.world, town: town || DATA.town };
  WEATHER = DATA.state?.weather || null; applyTime();
  updateNpcBubbles(DATA.town);
  syncWorld(DATA.world);
  const s = DATA.state;
  if (s) {
    TZ = s.tz || 'UTC';
    if (!DEMO) {
      const cur = currentPlan(s);
      const changed = s.thought !== lastThought;
      setActivity(cur.place, cur.activity);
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
// He can line up several activities per thought; show the one he's on right now.
function currentPlan(s) {
  const sched = Array.isArray(s.schedule) && s.schedule.length ? s.schedule : null;
  if (!sched) return { place: s.location, activity: s.activity };
  let cur = sched[0];
  for (const item of sched) if (new Date(item.at).getTime() <= Date.now()) cur = item;
  return { place: cur.place, activity: cur.activity };
}
setInterval(() => { if (!DEMO && DATA.state && placedOnce) { const c = currentPlan(DATA.state); if (c.place !== z.place || c.activity !== z.activity) { setActivity(c.place, c.activity); renderPanel(); } } }, 10000);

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
    const mono = s.monologue?.[0];
    $('#mono').innerHTML = mono ? `<b>Inner monologue:</b> ${esc(mono.text)}${mono.focus ? `<br><b>Thinking about next:</b> ${esc(mono.focus)}` : ''}` : '';
    $('#wants').innerHTML = (s.wants?.length ? `<b>Wants:</b> ${s.wants.map((w) => `<span class="tag">${esc(w.text)}</span>`).join(' ')}` : '')
      + (s.dayPlan?.items?.length ? `<div style="margin-top:6px"><b>Today's plan:</b> ${s.dayPlan.items.map((i) => `${i.done ? '✅' : '⬜'} ${esc(i.text)}`).join(' · ')}</div>` : '')
      + ((s.quests || []).filter((q) => !q.done).map((q) => `<div style="margin-top:4px"><b>Quest:</b> ${esc(q.name)} (${q.steps.filter((x) => x.done).length}/${q.steps.length}) · next: ${esc(q.steps.find((x) => !x.done)?.text || '')}</div>`).join(''));
    const upcoming = (s.schedule || []).filter((x) => new Date(x.at).getTime() > Date.now());
    if (upcoming.length) $('#doing').textContent += ` · then ${upcoming.map((x) => String(x.activity).replaceAll('_', ' ')).join(', then ')}`;
    const nextAt = s.nextThinkAt ? new Date(s.nextThinkAt).getTime() : s.lastTick && s.intervalMin ? new Date(s.lastTick).getTime() + s.intervalMin * 60000 : null;
    const left = nextAt ? Math.round((nextAt - Date.now()) / 60000) : null;
    const nextTxt = s.onBreak && left > 0 ? ` · taking a ${left}-min break from thinking (his choice)` : left > 0 ? ' · 🛠️ busy doing it' : ' · 💭 thinking';
    $('#meta').textContent = `Last thought ${ago(s.lastTick)}${nextTxt}${DEMO ? ' · DEMO MODE' : ''}`;
    $('#coins').textContent = `🪙 ${s.coins ?? 0} coins${s.faints ? ` · fainted ${s.faints}×` : ''}${s.danger?.length ? ` · ⚠️ ${s.danger.join(', ')}!` : ''}`;
    for (const [k] of NEED_INFO) { const v = Math.round((k === 'health' ? s.health ?? 100 : s.needs?.[k]) ?? 0); $(`#b-${k}`).style.width = v + '%'; $(`#n-${k}`).textContent = v; }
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
    const lvl = (n) => Math.min(10, Math.floor(Math.log2((n || 0) + 1)));
    const skills = Object.entries(s?.practice || {}).filter(([, n]) => lvl(n) > 0).sort((a, b) => b[1] - a[1]).map(([k, n]) => `<span class="tag">${esc(k.replaceAll('_', ' '))} · lvl ${lvl(n)}</span>`).join(' ');
    const examples = (DATA.mind?.examples || []).slice().reverse().map((e) => `<div class="entry">When ${esc(e.situation)}, he chose to <b>${esc(String(e.activity).replaceAll('_', ' '))}</b> because “${esc(e.why)}”${e.note ? `<br><small>${esc(e.note)}</small>` : ''}</div>`).join('');
    const done = (s?.wantsDone || []).slice(0, 6).map((w) => `<div class="entry">✅ ${esc(w.text)}</div>`).join('');
    body.innerHTML = `<h2>Skills (he levels up with practice)</h2><p>${skills || 'None yet.'}</p>
      <h2 style="margin-top:12px">Wants he got</h2>${done || '<p>Nothing yet.</p>'}
      <h2 style="margin-top:12px">His own training examples</h2><p><small>Every night he reviews his day, rewrites his lessons and goals, and keeps his best decisions to learn from.${s?.reflections ? ` He has reflected ${s.reflections} time${s.reflections > 1 ? 's' : ''}.` : ''}</small></p>${examples || '<p>None yet: he picks these at bedtime.</p>'}
      <h2 style="margin-top:12px">His mind files (he rewrites these himself)</h2>${mindHtml}${edits ? `<p><small>${edits}</small></p>` : ''}<h2 style="margin-top:12px">How he has changed</h2>${grown}<h2 style="margin-top:12px">What he remembers</h2>${mem}<h2 style="margin-top:12px">Lately</h2>${recent || '<p>Nothing yet.</p>'}`;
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
$('#overview').onclick = () => { follow = false; $('#follow').classList.remove('on'); camera.position.set(0, 50, 78); controls.target.set(0, 0, 0); };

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
    camera.position.set(0, 50, 78); controls.target.set(0, 0, 0); controls.update();
    if (ghost.react > 0) { ghost.react = 0; setBubble(lastThought); }
  }
}
function clampIsland(p) { const r = Math.hypot(p.x, p.z); const m = ISLAND_R + 8; if (r > m) { p.x *= m / r; p.z *= m / r; } } // ghosts can float a bit over the sea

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
  try { cv.requestPointerLock()?.catch?.(() => {}); } catch {} // some embedded browsers refuse; drag-to-look still works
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
  animated.forEach((o) => { if (o.userData.spin) o.rotation.y += dt * 0.8; if (o.userData.flag) o.rotation.y = Math.sin(t * 3) * 0.3; if (o.userData.swing) o.rotation.x = Math.sin(t * 1.6) * 0.45; if (o.userData.flicker) o.scale.set(1 + Math.sin(t * 17) * 0.08, 1 + Math.sin(t * 13) * 0.18, 1); });
  blinkers.forEach((b) => (b.visible = Math.sin(t * 4) > 0));
  updateClock(t);
  updateLife(dt, t);
  updateWeather(dt);
  placeNpcBubbles();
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

window.wobbleton = { camera, controls, renderer, scene, Z, z, setActivity, setBubble, ghost, setGhost }; // handy in the browser console

applyTime();
refresh();
setInterval(refresh, 60000);
frame();
