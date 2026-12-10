import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// ---------------------------------------------------------------------------
// SLIDE RUN — three.js runner. Character: KayKit Knight (CC0), animations:
// KayKit Character Animations (CC0). Everything self-hosted, no CDN.
// ---------------------------------------------------------------------------

const LANES = [-2.35, 0, 2.35];
const GRAVITY = 27;
const JUMP_V = 8.6;
const SLIDE_TIME = 0.72;
const PLAYER_HEIGHT = 1.72;
const SLIDE_HEIGHT = 0.8;
const FACE_Y = Math.PI;

const canvas = document.getElementById('scene');
const ui = {
  hud: document.getElementById('hud'),
  distance: document.getElementById('distance'),
  coins: document.getElementById('coins'),
  start: document.getElementById('start'),
  over: document.getElementById('over'),
  loading: document.getElementById('loading'),
  finalDistance: document.getElementById('finalDistance'),
  finalCoins: document.getElementById('finalCoins'),
  best: document.getElementById('best'),
  startBtn: document.getElementById('startBtn'),
  againBtn: document.getElementById('againBtn'),
};

const CAPTURE = new URLSearchParams(location.search).has('capture');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: CAPTURE });
renderer.setPixelRatio(CAPTURE ? 1 : Math.min(window.devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x9ec7e8, 50, 160);

const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 500);
camera.position.set(0, 5.0, 9.8);
camera.lookAt(0, 1.6, -5);

// --- sky -------------------------------------------------------------------
function skyTexture() {
  const c = document.createElement('canvas');
  c.width = 8; c.height = 256;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, '#2b6cb0');
  grad.addColorStop(0.35, '#63a4d8');
  grad.addColorStop(0.62, '#a8d3ef');
  grad.addColorStop(0.82, '#e4f1f9');
  grad.addColorStop(1.0, '#f6efe0');
  g.fillStyle = grad;
  g.fillRect(0, 0, 8, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const sky = new THREE.Mesh(
  new THREE.SphereGeometry(320, 24, 16),
  new THREE.MeshBasicMaterial({ map: skyTexture(), side: THREE.BackSide, depthWrite: false, fog: false })
);
scene.add(sky);

// --- lights ----------------------------------------------------------------
scene.add(new THREE.HemisphereLight(0xdff0ff, 0x4a6b3f, 1.35));
const sun = new THREE.DirectionalLight(0xfff1d4, 2.5);
sun.position.set(-9, 16, 8);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -14;
sun.shadow.camera.right = 14;
sun.shadow.camera.top = 14;
sun.shadow.camera.bottom = -14;
sun.shadow.camera.far = 60;
sun.shadow.bias = -0.0012;
scene.add(sun);
scene.add(sun.target);

// --- stone texture ---------------------------------------------------------
function stoneTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#8f8b83';
  g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      const px = x * 64 + (y % 2 ? 32 : 0);
      const shade = 132 + Math.floor(Math.random() * 26);
      g.fillStyle = `rgb(${shade},${shade - 4},${shade - 12})`;
      g.fillRect((px % 256) + 1.5, y * 64 + 1.5, 61, 61);
      g.fillStyle = `rgba(255,255,255,0.05)`;
      g.fillRect((px % 256) + 1.5, y * 64 + 1.5, 61, 3);
    }
  }
  for (let i = 0; i < 900; i++) {
    g.fillStyle = `rgba(0,0,0,${Math.random() * 0.06})`;
    g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const roadTex = stoneTexture();
roadTex.repeat.set(2, 6);

// --- track -----------------------------------------------------------------
const SEG_LEN = 24;
const SEG_COUNT = 12;
const segGroup = new THREE.Group();
scene.add(segGroup);

const roadGeo = new THREE.BoxGeometry(7.6, 0.8, SEG_LEN);
const roadMat = new THREE.MeshStandardMaterial({ map: roadTex, color: 0xbfb8ad, roughness: 0.92, metalness: 0.0 });
const curbGeo = new THREE.BoxGeometry(0.5, 0.55, SEG_LEN);
const curbMat = new THREE.MeshStandardMaterial({ color: 0x6f6a61, roughness: 0.95 });
const edgeGeo = new THREE.BoxGeometry(9.5, 0.3, SEG_LEN);
const edgeMat = new THREE.MeshStandardMaterial({ color: 0x8a8378, roughness: 1 });

const segments = [];
for (let i = 0; i < SEG_COUNT; i++) {
  const seg = new THREE.Group();
  const road = new THREE.Mesh(roadGeo, roadMat);
  road.position.y = -0.4;
  road.receiveShadow = true;
  seg.add(road);

  const base = new THREE.Mesh(edgeGeo, edgeMat);
  base.position.y = -0.72;
  seg.add(base);

  for (const sx of [-1, 1]) {
    const curb = new THREE.Mesh(curbGeo, curbMat);
    curb.position.set(sx * 3.95, -0.05, 0);
    curb.receiveShadow = true;
    seg.add(curb);
  }
  seg.position.z = 34 - i * SEG_LEN;
  segGroup.add(seg);
  segments.push(seg);
}

// --- floating islands (scenery) --------------------------------------------
const islandGeo = new THREE.CylinderGeometry(4.2, 2.6, 1.6, 7);
const grassGeo = new THREE.CylinderGeometry(4.25, 4.0, 0.35, 7);
const islandMat = new THREE.MeshStandardMaterial({ color: 0x7b6a52, roughness: 1, flatShading: true });
const grassMat = new THREE.MeshStandardMaterial({ color: 0x6fae4b, roughness: 0.95, flatShading: true });
const treeTrunkGeo = new THREE.CylinderGeometry(0.16, 0.22, 1.3, 6);
const treeTopGeo = new THREE.ConeGeometry(0.95, 2.2, 6);
const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4b32, roughness: 1 });
const topMat = new THREE.MeshStandardMaterial({ color: 0x3f8f43, roughness: 1, flatShading: true });

const islands = [];
for (let i = 0; i < 8; i++) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(islandGeo, islandMat);
  g.add(body);
  const grass = new THREE.Mesh(grassGeo, grassMat);
  grass.position.y = 0.9;
  g.add(grass);
  for (let t = 0; t < 2; t++) {
    const trunk = new THREE.Mesh(treeTrunkGeo, trunkMat);
    trunk.position.set(-1.4 + t * 2.8, 1.7, -0.6 + t * 1.2);
    g.add(trunk);
    const top = new THREE.Mesh(treeTopGeo, topMat);
    top.position.set(trunk.position.x, 3.1, trunk.position.z);
    g.add(top);
  }
  const side = i % 2 === 0 ? -1 : 1;
  g.position.set(side * (13 + Math.random() * 8), -3.5 + Math.random() * 5, 10 - i * 26);
  g.rotation.y = Math.random() * Math.PI;
  scene.add(g);
  islands.push(g);
}


// --- distant castle (static silhouette) ------------------------------------
function buildCastle() {
  const g = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({ color: 0x9aa7b4, roughness: 1, flatShading: true });
  const roof = new THREE.MeshStandardMaterial({ color: 0x5b6f86, roughness: 1, flatShading: true });
  const keep = new THREE.Mesh(new THREE.BoxGeometry(9, 12, 9), stone);
  keep.position.y = 6;
  g.add(keep);
  for (const [x, z, h] of [[-7, 4, 17], [7, 4, 15], [-7, -4, 14], [7, -4, 18]]) {
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.3, h, 8), stone);
    tower.position.set(x, h / 2, z);
    g.add(tower);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(2.7, 3.4, 8), roof);
    cone.position.set(x, h + 1.7, z);
    g.add(cone);
  }
  const flag = new THREE.Mesh(new THREE.ConeGeometry(1.6, 5, 4), roof);
  flag.position.set(0, 14, 0);
  g.add(flag);
  return g;
}
const castle = buildCastle();
castle.position.set(26, -1, -118);
castle.rotation.y = -0.35;
scene.add(castle);
const castle2 = buildCastle();
castle2.position.set(-34, -2, -138);
castle2.rotation.y = 0.5;
castle2.scale.setScalar(1.35);
scene.add(castle2);

// --- clouds ----------------------------------------------------------------
const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.92, fog: false });
const cloudGeo = new THREE.SphereGeometry(1, 8, 6);
const clouds = [];
for (let i = 0; i < 9; i++) {
  const c = new THREE.Group();
  for (let p = 0; p < 4; p++) {
    const m = new THREE.Mesh(cloudGeo, cloudMat);
    m.position.set((p - 1.5) * 2.2, Math.random() * 0.8, Math.random() * 1.6);
    m.scale.set(2.4 + Math.random(), 1.4 + Math.random() * 0.5, 2);
    c.add(m);
  }
  c.position.set((Math.random() - 0.5) * 90, 20 + Math.random() * 12, -30 - Math.random() * 90);
  scene.add(c);
  clouds.push(c);
}

// --- obstacles -------------------------------------------------------------
const blockGeo = new THREE.BoxGeometry(1.75, 0.95, 1.15);
const blockMat = new THREE.MeshStandardMaterial({ color: 0x9c6b3f, roughness: 0.85 });
const blockTrimGeo = new THREE.BoxGeometry(1.85, 0.12, 1.25);
const blockTrimMat = new THREE.MeshStandardMaterial({ color: 0x5c3d22, roughness: 0.9 });
const tallGeo = new THREE.CylinderGeometry(0.82, 1.02, 2.6, 7);
const tallMat = new THREE.MeshStandardMaterial({ color: 0x8d8578, roughness: 0.95, flatShading: true });
const tallTopGeo = new THREE.CylinderGeometry(0.9, 0.9, 0.22, 7);
const tallTopMat = new THREE.MeshStandardMaterial({ color: 0x6d6659, roughness: 1, flatShading: true });
const gatePostGeo = new THREE.BoxGeometry(0.26, 2.35, 0.26);
const gateBarGeo = new THREE.BoxGeometry(2.4, 0.34, 0.34);
const gateMat = new THREE.MeshStandardMaterial({ color: 0xb0442f, roughness: 0.7 });

function makeObstacle(kind) {
  const g = new THREE.Group();
  if (kind === 'low') {
    const m = new THREE.Mesh(blockGeo, blockMat);
    m.position.y = 0.48;
    m.castShadow = true;
    g.add(m);
    const trim = new THREE.Mesh(blockTrimGeo, blockTrimMat);
    trim.position.y = 0.93;
    trim.castShadow = true;
    g.add(trim);
  } else if (kind === 'tall') {
    const m = new THREE.Mesh(tallGeo, tallMat);
    m.position.y = 1.3;
    m.rotation.y = Math.random() * Math.PI;
    m.castShadow = true;
    g.add(m);
    const cap = new THREE.Mesh(tallTopGeo, tallTopMat);
    cap.position.y = 2.6;
    cap.castShadow = true;
    g.add(cap);
  } else if (kind === 'gate') {
    for (const sx of [-1, 1]) {
      const p = new THREE.Mesh(gatePostGeo, gateMat);
      p.position.set(sx * 1.15, 1.17, 0);
      p.castShadow = true;
      g.add(p);
    }
    const bar = new THREE.Mesh(gateBarGeo, gateMat);
    bar.position.y = 1.95;
    bar.castShadow = true;
    g.add(bar);
  }
  g.userData.kind = kind;
  scene.add(g);
  return g;
}

const obstaclePool = [];
function getObstacle(kind) {
  let o = obstaclePool.find((x) => x.userData.kind === kind && !x.userData.active);
  if (!o) {
    o = makeObstacle(kind);
    obstaclePool.push(o);
  }
  o.userData.active = true;
  o.visible = true;
  return o;
}
function freeObstacle(o) {
  o.userData.active = false;
  o.visible = false;
  o.position.z = 999;
}

// --- coins -----------------------------------------------------------------
const coinGeo = new THREE.TorusGeometry(0.26, 0.085, 8, 18);
const coinMat = new THREE.MeshStandardMaterial({ color: 0xffcf4a, emissive: 0x8a5a00, emissiveIntensity: 0.45, roughness: 0.35, metalness: 0.7 });
const coinPool = [];
function getCoin() {
  let c = coinPool.find((x) => !x.userData.active);
  if (!c) {
    c = new THREE.Mesh(coinGeo, coinMat);
    c.castShadow = true;
    scene.add(c);
    coinPool.push(c);
  }
  c.userData.active = true;
  c.visible = true;
  return c;
}

// --- player ----------------------------------------------------------------
const player = {
  lane: 1,
  x: 0,
  y: 0,
  vy: 0,
  sliding: 0,
  height: PLAYER_HEIGHT,
  jumping: false,
  dead: false,
  root: new THREE.Group(),
  model: null,
};
scene.add(player.root);

let mixer = null;
const actions = {};
let current = null;

function play(name, fade = 0.18, opts = {}) {
  const next = actions[name];
  if (!next || (current && current.name === name && !opts.restart)) return;
  next.reset();
  next.setLoop(opts.once ? THREE.LoopOnce : THREE.LoopRepeat, opts.once ? 1 : Infinity);
  next.clampWhenFinished = !!opts.once;
  next.timeScale = opts.timeScale || 1;
  next.enabled = true;
  next.setEffectiveWeight(1);
  if (current && current.action !== next) next.crossFadeFrom(current.action, fade, false);
  next.play();
  current = { name, action: next };
}

// --- game state ------------------------------------------------------------
const state = {
  mode: 'menu',
  timeScale: 1,
  speed: 11,
  distance: 0,
  coins: 0,
  spawnTimer: 1.2,
  coinTimer: 0.6,
  best: Number(localStorage.getItem('sliderun.best') || 0),
  t: 0,
};

function resetWorld() {
  state.speed = 11;
  state.distance = 0;
  state.coins = 0;
  state.spawnTimer = 1.6;
  state.t = 0;
  player.lane = 1;
  player.x = 0;
  player.y = 0;
  player.vy = 0;
  player.sliding = 0;
  player.jumping = false;
  player.dead = false;
  player.height = PLAYER_HEIGHT;
  player.root.position.set(0, 0, 0);
  player.root.rotation.set(0, FACE_Y, 0);
  for (const o of obstaclePool) freeObstacle(o);
  for (const c of coinPool) { c.userData.active = false; c.visible = false; c.position.z = 999; }
  for (let i = 0; i < segments.length; i++) segments[i].position.z = 34 - i * SEG_LEN;
  for (let i = 0; i < islands.length; i++) {
    islands[i].position.z = 10 - i * 26;
  }
  ui.distance.textContent = '0';
  ui.coins.textContent = '0';
  play('Running_A', 0.1, { restart: true });
  spawnPattern(-46);
  spawnPattern(-72);
}

// --- spawning --------------------------------------------------------------
function spawnPattern(z) {
  const roll = Math.random();
  const laneSet = [0, 1, 2];
  if (roll < 0.34) {
    const lane = laneSet[Math.floor(Math.random() * 3)];
    const o = getObstacle('low');
    o.position.set(LANES[lane], 0, z);
    addCoinLine(laneSet.filter((l) => l !== lane)[Math.floor(Math.random() * 2)], z);
  } else if (roll < 0.62) {
    const lane = laneSet[Math.floor(Math.random() * 3)];
    const o = getObstacle('gate');
    o.position.set(LANES[lane], 0, z);
    addCoinLine(lane, z, 0.62);
  } else if (roll < 0.85) {
    const lane = laneSet[Math.floor(Math.random() * 3)];
    const o = getObstacle('tall');
    o.position.set(LANES[lane], 0, z);
    const free = laneSet.filter((l) => l !== lane);
    addCoinLine(free[Math.floor(Math.random() * free.length)], z);
  } else {
    const blocked = Math.random() < 0.5 ? [0, 1] : [1, 2];
    for (const lane of blocked) {
      const o = getObstacle('low');
      o.position.set(LANES[lane], 0, z);
    }
    addCoinLine(blocked[0] === 0 ? 2 : 0, z);
  }
}

function addCoinLine(lane, z, y = 1.0, count = 5) {
  for (let i = 0; i < count; i++) {
    const c = getCoin();
    c.position.set(LANES[lane], y, z - i * 1.7);
    c.userData.spin = Math.random() * Math.PI;
  }
}

// --- input -----------------------------------------------------------------
function moveLane(dir) {
  if (state.mode !== 'playing' || player.dead) return;
  const next = Math.min(2, Math.max(0, player.lane + dir));
  if (next !== player.lane) {
    player.lane = next;
    player.root.rotation.z = dir * 0.18;
  }
}

function doJump() {
  if (state.mode !== 'playing' || player.dead || player.jumping) return;
  if (player.sliding > 0) {
    player.sliding = 0;
    player.height = PLAYER_HEIGHT;
  }
  player.jumping = true;
  player.vy = JUMP_V;
  const airtime = (2 * JUMP_V) / GRAVITY;
  const clip = actions.Jump_Full_Short;
  const ts = clip && clip.getClip().duration ? clip.getClip().duration / airtime : 1;
  play('Jump_Full_Short', 0.08, { once: true, timeScale: ts, restart: true });
}

function doSlide() {
  if (state.mode !== 'playing' || player.dead || player.sliding > 0) return;
  if (player.jumping) return;
  player.sliding = SLIDE_TIME;
  player.height = SLIDE_HEIGHT;
  play('Crouching', 0.1, { restart: true });
}

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  switch (e.key) {
    case 'ArrowLeft': case 'a': case 'A': moveLane(-1); break;
    case 'ArrowRight': case 'd': case 'D': moveLane(1); break;
    case 'ArrowUp': case 'w': case 'W': case ' ': doJump(); break;
    case 'ArrowDown': case 's': case 'S': doSlide(); break;
    case 'Enter':
      if (state.mode === 'menu') startGame();
      else if (state.mode === 'dead') startGame();
      break;
  }
});

let touchStart = null;
function onDown(x, y) { touchStart = { x, y, t: performance.now() }; }
function onUp(x, y) {
  if (!touchStart) return;
  const dx = x - touchStart.x;
  const dy = y - touchStart.y;
  const adx = Math.abs(dx), ady = Math.abs(dy);
  if (Math.max(adx, ady) < 24) { touchStart = null; return; }
  if (adx > ady) moveLane(dx > 0 ? -1 : 1); // RTL feel: swipe right goes left? keep natural below
  else if (dy < 0) doJump();
  else doSlide();
  touchStart = null;
}
// natural mapping: swipe right -> right lane
window.addEventListener('touchstart', (e) => {
  const t = e.changedTouches[0];
  onDown(t.clientX, t.clientY);
}, { passive: true });
window.addEventListener('touchend', (e) => {
  const t = e.changedTouches[0];
  const dx = t.clientX - (touchStart ? touchStart.x : 0);
  const dy = t.clientY - (touchStart ? touchStart.y : 0);
  const adx = Math.abs(dx), ady = Math.abs(dy);
  if (Math.max(adx, ady) < 24) { touchStart = null; return; }
  if (adx > ady) moveLane(dx > 0 ? 1 : -1);
  else if (dy < 0) doJump();
  else doSlide();
  touchStart = null;
}, { passive: true });

window.addEventListener('mousedown', (e) => onDown(e.clientX, e.clientY));
window.addEventListener('mouseup', (e) => {
  if (!touchStart) return;
  const dx = e.clientX - touchStart.x, dy = e.clientY - touchStart.y;
  const adx = Math.abs(dx), ady = Math.abs(dy);
  if (Math.max(adx, ady) >= 24) {
    if (adx > ady) moveLane(dx > 0 ? 1 : -1);
    else if (dy < 0) doJump();
    else doSlide();
  }
  touchStart = null;
});

// --- flow ------------------------------------------------------------------
function startGame() {
  resetWorld();
  state.mode = 'playing';
  ui.start.classList.add('hidden');
  ui.over.classList.add('hidden');
  ui.hud.classList.remove('hidden');
}

function gameOver() {
  state.mode = 'dead';
  player.dead = true;
  play('Death_A', 0.1, { once: true });
  const d = Math.floor(state.distance);
  ui.finalDistance.textContent = d;
  ui.finalCoins.textContent = state.coins;
  if (d > state.best) {
    state.best = d;
    localStorage.setItem('sliderun.best', String(d));
  }
  ui.best.textContent = Math.floor(state.best);
  setTimeout(() => ui.over.classList.remove('hidden'), 900);
}

ui.startBtn.addEventListener('click', startGame);
ui.againBtn.addEventListener('click', startGame);

// --- load ------------------------------------------------------------------
const loader = new GLTFLoader();
function load(url) {
  return new Promise((res, rej) => loader.load(url, res, undefined, rej));
}

async function init() {
  const [knight, basic, advanced, general] = await Promise.all([
    load('./assets/Barbarian.glb'),
    load('./assets/MovementBasic.glb'),
    load('./assets/MovementAdvanced.glb'),
    load('./assets/General.glb'),
  ]);

  const model = knight.scene;
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  const scale = 1.72 / size.y;
  model.scale.setScalar(scale);
  model.position.y = -box.min.y * scale;
  model.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = false;
      o.frustumCulled = false;
    }
  });
  player.root.add(model);
  player.model = model;
  // KayKit characters face +Z in their own space; the runner faces away from the camera
  player.root.rotation.y = FACE_Y;

  mixer = new THREE.AnimationMixer(model);
  const clips = [...basic.animations, ...advanced.animations, ...general.animations];
  for (const clip of clips) {
    const a = mixer.clipAction(clip);
    actions[clip.name] = a;
  }
  play('Running_A', 0, { restart: true });

  ui.loading.classList.add('hidden');
  window.__ready = true;
}

// --- loop ------------------------------------------------------------------
const clock = new THREE.Clock();

function updatePlayer(dt) {
  const targetX = LANES[player.lane];
  player.x += (targetX - player.x) * Math.min(1, dt * 12);
  player.root.position.x = player.x;
  player.root.rotation.z *= 1 - Math.min(1, dt * 6);

  if (player.jumping) {
    player.vy -= GRAVITY * dt;
    player.y += player.vy * dt;
    if (player.y <= 0) {
      player.y = 0;
      player.vy = 0;
      player.jumping = false;
      if (state.mode === 'playing') play('Running_A', 0.12, { restart: false });
    }
  }
  player.root.position.y = player.y;

  if (player.sliding > 0) {
    player.sliding -= dt;
    if (player.sliding <= 0) {
      player.sliding = 0;
      player.height = PLAYER_HEIGHT;
      if (!player.jumping && state.mode === 'playing') play('Running_A', 0.12, { restart: false });
    }
  }
}

function checkCollisions() {
  const playerTop = player.y + player.height;
  for (const o of obstaclePool) {
    if (!o.userData.active) continue;
    const dz = o.position.z - 0;
    if (Math.abs(dz) > 0.85) continue;
    const laneX = o.position.x;
    if (Math.abs(laneX - player.x) > 1.05) continue;
    const kind = o.userData.kind;
    if (kind === 'low' && player.y < 0.9) { gameOver(); return; }
    if (kind === 'gate' && playerTop > 1.45) { gameOver(); return; }
    if (kind === 'tall') { gameOver(); return; }
  }
  for (const c of coinPool) {
    if (!c.userData.active) continue;
    const dz = c.position.z;
    if (Math.abs(dz) > 0.9) continue;
    if (Math.abs(c.position.x - player.x) > 0.9) continue;
    if (Math.abs(c.position.y - (player.y + 0.9)) > 1.25) continue;
    c.userData.active = false;
    c.visible = false;
    c.position.z = 999;
    state.coins += 1;
    ui.coins.textContent = state.coins;
  }
}

function loop() {
  const dt = Math.min(clock.getDelta(), 0.05) * state.timeScale;
  state.t += dt;

  if (state.mode === 'playing') {
    state.speed = Math.min(19.5, 11 + state.distance * 0.0075);
    const dz = state.speed * dt;
    state.distance += dz;

    for (const seg of segments) {
      seg.position.z += dz;
      if (seg.position.z > 34) seg.position.z -= SEG_COUNT * SEG_LEN;
    }
    for (const isl of islands) {
      isl.position.z += dz * 0.92;
      if (isl.position.z > 18) isl.position.z -= 8 * 26;
    }
    for (const o of obstaclePool) {
      if (!o.userData.active) continue;
      o.position.z += dz;
      if (o.position.z > 10) freeObstacle(o);
    }
    for (const c of coinPool) {
      if (!c.userData.active) continue;
      c.position.z += dz;
      c.rotation.y += dt * 4;
      if (c.position.z > 10) { c.userData.active = false; c.visible = false; }
    }

    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnPattern(-100);
      state.spawnTimer = 11 / state.speed + Math.random() * 0.35;
    }

    updatePlayer(dt);
    checkCollisions();
    ui.distance.textContent = Math.floor(state.distance);
  } else if (state.mode === 'dead') {
    updatePlayer(dt);
  } else {
    player.root.rotation.y = FACE_Y + Math.sin(state.t * 0.6) * 0.12;
  }

  if (mixer) mixer.update(dt);

  const camX = player.x * 0.4;
  camera.position.x += (camX - camera.position.x) * Math.min(1, dt * 5);
  camera.position.y = 5.0 + player.y * 0.18;
  camera.lookAt(player.x * 0.25, 1.6 + player.y * 0.35, -5);
  sun.position.set(player.x - 9, 16, 8);
  sun.target.position.set(player.x, 0, -2);

  renderer.render(scene, camera);
}

function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

init().then(() => {
  clock.start();
  renderer.setAnimationLoop(loop);
}).catch((err) => {
  console.error('load failed', err);
  ui.loading.querySelector('.panel').innerHTML = '<p class="sub">مش قادر يحمّل الملفات</p>';
});

// test hooks (harmless in production)
window.__game = {
  state, player, actions,
  jump: doJump, slide: doSlide,
  lane: moveLane,
  start: startGame,
  setSpeed: (v) => { state.speed = v; },
  setTimeScale: (v) => { state.timeScale = v; },
  setLane: (l) => { player.lane = l; player.x = LANES[l]; },
  get currentAnim() { return current && current.name; },
  get actionTime() { return current && current.action ? current.action.time : 0; },
  spawnAt: (z) => spawnPattern(z),
  die: () => gameOver(),
  obstacles: () => obstaclePool.filter((o) => o.userData.active).map((o) => ({ kind: o.userData.kind, x: +o.position.x.toFixed(2), z: +o.position.z.toFixed(2) })),
};
