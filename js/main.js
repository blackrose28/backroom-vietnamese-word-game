// Level 0 — Escape the Backrooms
// A first-person three.js game: find 3 golden keys, reach the EXIT,
// and when an entity catches you, answer a Vietnamese word quiz to
// break free. All UI is English except the quiz itself.

import * as THREE from "three";
import { WORDS } from "./words.js";
import { ENTITY_TYPES, animateEntity } from "./entities.js";
import { GameAudio } from "./audio.js";

/* ============================== Maze ============================== */
// # wall, . floor, P player start, K golden key, E exit door
const MAP = [
  "########################",
  "#P....#......#....K....#",
  "#.....#......#.........#",
  "#..#.....##......#.....#",
  "#..#...........#...#...#",
  "#......#....#......#...#",
  "###.####....#..##......#",
  "#......#.......#....#..#",
  "#..##......#.......##..#",
  "#..##..#...#...#.......#",
  "#......#.......#...#...#",
  "#....#.....##......#...#",
  "#K...#..........#......#",
  "#......#....#......##..#",
  "#..#.......#....#......#",
  "#..#....#.......#...K.E#",
  "########################",
];
const CELL = 4;
const WALL_H = 3.4;
const MAP_W = MAP[0].length;
const MAP_H = MAP.length;

const cellToWorld = (cx, cz) => ({
  x: (cx - MAP_W / 2 + 0.5) * CELL,
  z: (cz - MAP_H / 2 + 0.5) * CELL,
});

function isWallAt(x, z) {
  const cx = Math.floor(x / CELL + MAP_W / 2);
  const cz = Math.floor(z / CELL + MAP_H / 2);
  if (cx < 0 || cz < 0 || cx >= MAP_W || cz >= MAP_H) return true;
  return MAP[cz][cx] === "#";
}

// Move a circle (radius r) with axis-separated wall sliding.
function moveWithCollision(pos, dx, dz, r) {
  const nx = pos.x + dx;
  if (
    !isWallAt(nx + Math.sign(dx) * r, pos.z - r * 0.8) &&
    !isWallAt(nx + Math.sign(dx) * r, pos.z + r * 0.8) &&
    !isWallAt(nx + Math.sign(dx) * r, pos.z)
  ) {
    pos.x = nx;
  }
  const nz = pos.z + dz;
  if (
    !isWallAt(pos.x - r * 0.8, nz + Math.sign(dz) * r) &&
    !isWallAt(pos.x + r * 0.8, nz + Math.sign(dz) * r) &&
    !isWallAt(pos.x, nz + Math.sign(dz) * r)
  ) {
    pos.z = nz;
  }
}

/* ============================== Progress ============================== */
const SAVE_KEY = "backrooms-vn-progress-v1";
const progress = loadProgress();

function loadProgress() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        mastered: Array.isArray(parsed.mastered) ? parsed.mastered : [],
        misses: parsed.misses && typeof parsed.misses === "object" ? parsed.misses : {},
        escapes: parsed.escapes || 0,
        wins: parsed.wins || 0,
        bestTime: parsed.bestTime || null,
      };
    }
  } catch {
    /* localStorage unavailable — play without saving */
  }
  return { mastered: [], misses: {}, escapes: 0, wins: 0, bestTime: null };
}

function saveProgress() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(progress));
  } catch {
    /* ignore */
  }
}

/* ============================== Scene ============================== */
const canvas = document.getElementById("game");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = false;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b0903);
scene.fog = new THREE.FogExp2(0x0b0903, 0.045);

const camera = new THREE.PerspectiveCamera(72, 1, 0.1, 120);

const ambient = new THREE.AmbientLight(0xffe9b0, 0.32);
scene.add(ambient);
const hemi = new THREE.HemisphereLight(0xfff2c4, 0x2a2110, 0.35);
scene.add(hemi);

// The player's flashlight — the main light source.
const flashlight = new THREE.SpotLight(0xfff3d0, 60, 34, 0.62, 0.45, 1.4);
scene.add(flashlight, flashlight.target);

/* ---------- Procedural textures (no image files) ---------- */
function makeTexture(size, draw) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  draw(c.getContext("2d"), size);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const wallpaperTex = makeTexture(256, (g, s) => {
  g.fillStyle = "#b8a24e";
  g.fillRect(0, 0, s, s);
  for (let x = 0; x < s; x += 32) {
    g.fillStyle = "rgba(140,116,44,0.55)";
    g.fillRect(x, 0, 10, s);
    g.fillStyle = "rgba(226,205,130,0.5)";
    g.fillRect(x + 14, 0, 4, s);
  }
  // Damp stains creeping from the bottom and random blotches.
  for (let i = 0; i < 26; i++) {
    const x = Math.random() * s;
    const y = s - Math.random() * s * 0.55;
    const r = 14 + Math.random() * 52;
    const grad = g.createRadialGradient(x, y, 2, x, y, r);
    grad.addColorStop(0, "rgba(84,66,22,0.5)");
    grad.addColorStop(1, "rgba(84,66,22,0)");
    g.fillStyle = grad;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = "rgba(70,54,16,0.65)";
  g.fillRect(0, s - 16, s, 16);
});

const graffitiTex = (text) =>
  makeTexture(256, (g, s) => {
    g.drawImage(wallpaperTex.image, 0, 0);
    g.save();
    g.translate(s / 2, s / 2);
    g.rotate((Math.random() - 0.5) * 0.14);
    g.font = "bold 30px 'Comic Sans MS', cursive";
    g.textAlign = "center";
    g.fillStyle = "rgba(38,26,8,0.88)";
    const lines = text.split("\n");
    lines.forEach((line, i) => g.fillText(line, 0, (i - (lines.length - 1) / 2) * 36));
    g.restore();
  });

const carpetTex = makeTexture(256, (g, s) => {
  g.fillStyle = "#6e5c26";
  g.fillRect(0, 0, s, s);
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = Math.random() < 0.5 ? "rgba(52,42,14,0.5)" : "rgba(140,118,52,0.45)";
    g.fillRect(Math.random() * s, Math.random() * s, 2, 2);
  }
  for (let i = 0; i < 12; i++) {
    const x = Math.random() * s;
    const y = Math.random() * s;
    const r = 18 + Math.random() * 46;
    const grad = g.createRadialGradient(x, y, 2, x, y, r);
    grad.addColorStop(0, "rgba(40,32,10,0.55)");
    grad.addColorStop(1, "rgba(40,32,10,0)");
    g.fillStyle = grad;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
});
carpetTex.repeat.set(MAP_W, MAP_H);

const ceilingTex = makeTexture(256, (g, s) => {
  g.fillStyle = "#9a8d64";
  g.fillRect(0, 0, s, s);
  g.strokeStyle = "rgba(60,52,30,0.8)";
  g.lineWidth = 4;
  g.strokeRect(0, 0, s, s);
  for (let i = 0; i < 700; i++) {
    g.fillStyle = "rgba(70,60,34,0.5)";
    g.fillRect(Math.random() * s, Math.random() * s, 2, 2);
  }
  const grad = g.createRadialGradient(s * 0.7, s * 0.3, 4, s * 0.7, s * 0.3, 70);
  grad.addColorStop(0, "rgba(96,74,28,0.55)");
  grad.addColorStop(1, "rgba(96,74,28,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, s, s);
});
ceilingTex.repeat.set(MAP_W, MAP_H);

/* ---------- Build the level ---------- */
const wallMat = new THREE.MeshStandardMaterial({ map: wallpaperTex, roughness: 0.95 });
const graffitiMats = [
  "DON'T\nLOOK AWAY",
  "IT HEARS\nYOU",
  "NO EXIT\n← LIAR",
  "THE HUM\nNEVER STOPS",
  "DON'T\nTRUST\nTHE SMILE",
].map(
  (text) => new THREE.MeshStandardMaterial({ map: graffitiTex(text), roughness: 0.95 })
);

const wallGeo = new THREE.BoxGeometry(CELL, WALL_H, CELL);
const starts = { player: null, keys: [], exit: null };

for (let cz = 0; cz < MAP_H; cz++) {
  for (let cx = 0; cx < MAP_W; cx++) {
    const ch = MAP[cz][cx];
    const { x, z } = cellToWorld(cx, cz);
    if (ch === "#") {
      const interior = cx > 0 && cz > 0 && cx < MAP_W - 1 && cz < MAP_H - 1;
      const mat =
        interior && Math.random() < 0.09
          ? graffitiMats[Math.floor(Math.random() * graffitiMats.length)]
          : wallMat;
      const wall = new THREE.Mesh(wallGeo, mat);
      wall.position.set(x, WALL_H / 2, z);
      scene.add(wall);
    } else if (ch === "P") starts.player = { x, z };
    else if (ch === "K") starts.keys.push({ x, z });
    else if (ch === "E") starts.exit = { x, z };
  }
}

const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(MAP_W * CELL, MAP_H * CELL),
  new THREE.MeshStandardMaterial({ map: carpetTex, roughness: 1 })
);
floor.rotation.x = -Math.PI / 2;
scene.add(floor);

const ceiling = new THREE.Mesh(
  new THREE.PlaneGeometry(MAP_W * CELL, MAP_H * CELL),
  new THREE.MeshStandardMaterial({ map: ceilingTex, roughness: 1 })
);
ceiling.rotation.x = Math.PI / 2;
ceiling.position.y = WALL_H;
scene.add(ceiling);

// Fluorescent panels: most glow dimly, some flicker, some are dead.
const panels = [];
const panelGeo = new THREE.PlaneGeometry(2.4, 1.1);
for (let cz = 1; cz < MAP_H - 1; cz++) {
  for (let cx = 1; cx < MAP_W - 1; cx++) {
    if (MAP[cz][cx] === "#" || (cx + cz) % 2 !== 0) continue;
    const { x, z } = cellToWorld(cx, cz);
    const roll = Math.random();
    const kind = roll < 0.22 ? "dead" : roll < 0.48 ? "flicker" : "on";
    const mat = new THREE.MeshBasicMaterial({
      color: kind === "dead" ? 0x35301e : 0xfff6cf,
    });
    const panel = new THREE.Mesh(panelGeo, mat);
    panel.rotation.x = Math.PI / 2;
    panel.position.set(x, WALL_H - 0.03, z);
    scene.add(panel);
    panels.push({ mat, kind, phase: Math.random() * 100 });
  }
}

// A few cardboard boxes and puddles for flavour.
const boxMat = new THREE.MeshStandardMaterial({ color: 0x8a6f42, roughness: 1 });
for (let i = 0; i < 14; i++) {
  let x, z, tries = 0;
  do {
    const cx = 1 + Math.floor(Math.random() * (MAP_W - 2));
    const cz = 1 + Math.floor(Math.random() * (MAP_H - 2));
    ({ x, z } = cellToWorld(cx, cz));
    tries++;
  } while (isWallAt(x, z) && tries < 20);
  if (isWallAt(x, z)) continue;
  const size = 0.7 + Math.random() * 0.7;
  const box = new THREE.Mesh(new THREE.BoxGeometry(size, size, size), boxMat);
  box.position.set(x + (Math.random() - 0.5), size / 2, z + (Math.random() - 0.5));
  box.rotation.y = Math.random() * Math.PI;
  scene.add(box);
}
const puddleMat = new THREE.MeshStandardMaterial({
  color: 0x141a1c, roughness: 0.15, metalness: 0.4,
});
for (let i = 0; i < 10; i++) {
  const cx = 1 + Math.floor(Math.random() * (MAP_W - 2));
  const cz = 1 + Math.floor(Math.random() * (MAP_H - 2));
  const { x, z } = cellToWorld(cx, cz);
  if (isWallAt(x, z)) continue;
  const puddle = new THREE.Mesh(new THREE.CircleGeometry(0.6 + Math.random(), 20), puddleMat);
  puddle.rotation.x = -Math.PI / 2;
  puddle.position.set(x, 0.015, z);
  scene.add(puddle);
}

/* ---------- Keys and exit door ---------- */
function buildKey() {
  const gold = new THREE.MeshStandardMaterial({
    color: 0xffc93c, metalness: 0.85, roughness: 0.25,
    emissive: 0x664d00, emissiveIntensity: 0.7,
  });
  const group = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.06, 10, 24), gold);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.55, 10), gold);
  stem.position.y = -0.45;
  const tooth1 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.07, 0.07), gold);
  tooth1.position.set(0.1, -0.62, 0);
  const tooth2 = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.07, 0.07), gold);
  tooth2.position.set(0.075, -0.45, 0);
  group.add(ring, stem, tooth1, tooth2);
  const glow = new THREE.PointLight(0xffc93c, 6, 7, 1.6);
  group.add(glow);
  return group;
}

const keyObjects = starts.keys.map(({ x, z }) => {
  const mesh = buildKey();
  mesh.position.set(x, 1.3, z);
  scene.add(mesh);
  return { mesh, x, z, taken: false };
});

const exitGroup = new THREE.Group();
{
  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(2.0, 3.0, 0.25),
    new THREE.MeshStandardMaterial({ color: 0x2e2a1c, roughness: 0.8 })
  );
  frame.position.y = 1.5;
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 2.7, 0.14),
    new THREE.MeshStandardMaterial({
      color: 0x0e6b62, roughness: 0.5, metalness: 0.3,
      emissive: 0x063f39, emissiveIntensity: 0.8,
    })
  );
  door.position.set(0, 1.35, 0.08);
  const signTex = makeTexture(256, (g, s) => {
    g.fillStyle = "#06231f";
    g.fillRect(0, 0, s, s);
    g.font = "bold 92px Arial";
    g.textAlign = "center";
    g.fillStyle = "#5ff2d0";
    g.shadowColor = "#5ff2d0";
    g.shadowBlur = 26;
    g.fillText("EXIT", s / 2, s / 2 + 34);
  });
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 0.55),
    new THREE.MeshBasicMaterial({ map: signTex })
  );
  sign.position.set(0, 3.05, 0.16);
  const knob = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 12, 12),
    new THREE.MeshStandardMaterial({ color: 0xd8d8d8, metalness: 0.9, roughness: 0.3 })
  );
  knob.position.set(0.58, 1.3, 0.2);
  const exitLight = new THREE.PointLight(0x2ee6c0, 9, 10, 1.5);
  exitLight.position.set(0, 2.4, 1.2);
  exitGroup.add(frame, door, sign, knob, exitLight);
  exitGroup.position.set(starts.exit.x, 0, starts.exit.z + CELL / 2 - 0.2);
  exitGroup.rotation.y = Math.PI; // face into the room
  scene.add(exitGroup);
}

/* ---------- Entities ---------- */
const ENTITY_SPAWNS = [
  { cx: 21, cz: 2 },   // Bacteria — far top-right
  { cx: 12, cz: 8 },   // Smiler — centre
  { cx: 2, cz: 14 },   // Hound — bottom-left
  { cx: 21, cz: 13 },  // Partygoer — bottom-right
];

const entities = ENTITY_TYPES.map((type, i) => {
  const mesh = type.build();
  scene.add(mesh);
  const spawn = cellToWorld(ENTITY_SPAWNS[i].cx, ENTITY_SPAWNS[i].cz);
  return {
    type,
    mesh,
    pos: { x: spawn.x, z: spawn.z },
    spawn,
    stunTimer: 0,
    banishTimer: 0,
    phaseTimer: Math.random() * 2, // behaviour cycle clock
    headingJitter: 0,
  };
});

/* ============================== Game state ============================== */
const audio = new GameAudio();
let state = "menu"; // menu | playing | quiz | won
const player = { x: starts.player.x, z: starts.player.z, yaw: -Math.PI / 2, pitch: 0 };
let keysCollected = 0;
let stepAcc = 0; // distance since last footstep sound
let heartPhase = 0;
let elapsed = 0;
let graceTimer = 0; // seconds the player cannot be caught
let blackoutTimer = 14 + Math.random() * 14;
let blackoutLeft = 0;
let lastWord = null;
let quizEntity = null;
let quizWord = null;
let quizWrongOnce = false;
let escapesThisRun = 0;

const $ = (id) => document.getElementById(id);
const els = {
  hud: $("hud"), keysCount: $("keys-count"), objective: $("objective"),
  timer: $("timer"), compassArrow: $("compass-arrow"), compassLabel: $("compass-label"),
  wordsCount: $("words-count"), toast: $("toast"), danger: $("danger"),
  blackout: $("blackout"), touch: $("touch-controls"), heart: $("heart"),
  start: $("start-screen"), quiz: $("quiz-screen"), win: $("win-screen"),
};

let toastTimer = 0;
function toast(text, seconds = 2.6) {
  els.toast.textContent = text;
  els.toast.classList.remove("hidden");
  toastTimer = seconds;
}

function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

function updateHud() {
  els.keysCount.textContent = `${keysCollected} / 3`;
  els.timer.textContent = formatTime(elapsed);
  els.objective.textContent =
    keysCollected < 3 ? `Find ${3 - keysCollected} more golden key${3 - keysCollected > 1 ? "s" : ""}` : "Reach the EXIT door!";
  els.wordsCount.textContent = `Words learned: ${progress.mastered.length} / ${WORDS.length}`;
}

function resetRun() {
  player.x = starts.player.x;
  player.z = starts.player.z;
  player.yaw = -Math.PI / 2;
  player.pitch = 0;
  keysCollected = 0;
  elapsed = 0;
  graceTimer = 3;
  escapesThisRun = 0;
  for (const key of keyObjects) {
    key.taken = false;
    key.mesh.visible = true;
  }
  for (const e of entities) {
    e.pos.x = e.spawn.x;
    e.pos.z = e.spawn.z;
    e.stunTimer = 0;
    e.banishTimer = 0;
    e.mesh.visible = true;
  }
  updateHud();
}

/* ============================== Controls ============================== */
const keysDown = new Set();
window.addEventListener("keydown", (e) => keysDown.add(e.code));
window.addEventListener("keyup", (e) => keysDown.delete(e.code));

// Drag to look (mouse or touch on the canvas).
let lookPointer = null;
canvas.addEventListener("pointerdown", (e) => {
  lookPointer = { id: e.pointerId, x: e.clientX, y: e.clientY };
});
window.addEventListener("pointermove", (e) => {
  if (!lookPointer || e.pointerId !== lookPointer.id || state !== "playing") return;
  const dx = e.clientX - lookPointer.x;
  const dy = e.clientY - lookPointer.y;
  lookPointer.x = e.clientX;
  lookPointer.y = e.clientY;
  player.yaw -= dx * 0.0042;
  player.pitch = THREE.MathUtils.clamp(player.pitch - dy * 0.0035, -1.1, 1.1);
});
const endLook = (e) => {
  if (lookPointer && e.pointerId === lookPointer.id) lookPointer = null;
};
window.addEventListener("pointerup", endLook);
window.addEventListener("pointercancel", endLook);

// Virtual joystick.
const joystick = $("joystick");
const knob = $("joystick-knob");
const joy = { active: false, id: null, x: 0, y: 0 };
function setKnob(dx, dy) {
  knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
}
joystick.addEventListener("pointerdown", (e) => {
  joy.active = true;
  joy.id = e.pointerId;
  joystick.setPointerCapture(e.pointerId);
  moveJoystick(e);
  e.preventDefault();
});
joystick.addEventListener("pointermove", (e) => {
  if (joy.active && e.pointerId === joy.id) moveJoystick(e);
});
function moveJoystick(e) {
  const rect = joystick.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  let dx = e.clientX - cx;
  let dy = e.clientY - cy;
  const max = rect.width / 2 - 8;
  const len = Math.hypot(dx, dy);
  if (len > max) {
    dx = (dx / len) * max;
    dy = (dy / len) * max;
  }
  joy.x = dx / max;
  joy.y = dy / max;
  setKnob(dx, dy);
}
const endJoy = (e) => {
  if (joy.id === e.pointerId) {
    joy.active = false;
    joy.x = joy.y = 0;
    setKnob(0, 0);
  }
};
joystick.addEventListener("pointerup", endJoy);
joystick.addEventListener("pointercancel", endJoy);

/* ============================== Quiz ============================== */
function pickWord() {
  // Missed and unmastered words come first; mastered words rotate last.
  const scored = WORDS.map((w) => ({
    w,
    score:
      (progress.mastered.includes(w.word) ? 0 : 100) +
      (progress.misses[w.word] || 0) * 25 +
      Math.random() * 20 -
      (w === lastWord ? 60 : 0),
  }));
  scored.sort((a, b) => b.score - a.score);
  return scored[0].w;
}

function openQuiz(entity) {
  state = "quiz";
  quizEntity = entity;
  quizWord = pickWord();
  lastWord = quizWord;
  quizWrongOnce = false;
  audio.stinger();

  $("quiz-title").textContent = `${entity.type.name} caught you!`;
  $("quiz-lore").textContent = entity.type.lore;
  $("quiz-word").textContent = quizWord.word;
  // Highlight the word inside the sentence.
  const sentenceEl = $("quiz-sentence");
  sentenceEl.textContent = "";
  const idx = quizWord.sentence.indexOf(quizWord.word);
  if (idx >= 0) {
    sentenceEl.append(quizWord.sentence.slice(0, idx));
    const hl = document.createElement("span");
    hl.className = "hl";
    hl.textContent = quizWord.word;
    sentenceEl.append(hl, quizWord.sentence.slice(idx + quizWord.word.length));
  } else {
    sentenceEl.textContent = quizWord.sentence;
  }

  // Shuffle the choices so the answer is not always in the same slot.
  const order = quizWord.choices.map((_, i) => i).sort(() => Math.random() - 0.5);
  const choicesEl = $("quiz-choices");
  choicesEl.textContent = "";
  for (const choiceIdx of order) {
    const btn = document.createElement("button");
    btn.className = "choice-btn";
    btn.textContent = quizWord.choices[choiceIdx];
    btn.addEventListener("click", () => answerQuiz(btn, choiceIdx));
    choicesEl.append(btn);
  }
  $("quiz-hint").classList.add("hidden");
  $("quiz-feedback").textContent = "";
  els.quiz.classList.remove("hidden");
}

function answerQuiz(btn, choiceIdx) {
  if (state !== "quiz") return;
  if (choiceIdx === quizWord.answer) {
    btn.classList.add("right");
    audio.correct();
    if (!quizWrongOnce && !progress.mastered.includes(quizWord.word)) {
      progress.mastered.push(quizWord.word);
    }
    progress.escapes += 1;
    escapesThisRun += 1;
    saveProgress();
    $("quiz-feedback").textContent = "You broke free! Run!";
    setTimeout(closeQuiz, 850);
  } else {
    btn.classList.add("wrong");
    btn.disabled = true;
    quizWrongOnce = true;
    progress.misses[quizWord.word] = (progress.misses[quizWord.word] || 0) + 1;
    saveProgress();
    audio.wrong();
    const hint = $("quiz-hint");
    hint.textContent = `💡 ${quizWord.hint}`;
    hint.classList.remove("hidden");
    $("quiz-feedback").textContent = "Not quite — try again!";
  }
}

function closeQuiz() {
  els.quiz.classList.add("hidden");
  // Banish the catcher far away; stun the rest so he can escape.
  quizEntity.banishTimer = 12;
  quizEntity.mesh.visible = false;
  for (const e of entities) {
    if (e !== quizEntity) e.stunTimer = Math.max(e.stunTimer, 5);
  }
  graceTimer = 5;
  quizEntity = null;
  state = "playing";
  updateHud();
  toast("You broke free! Run! 🏃");
}

/* ============================== Win ============================== */
function winGame() {
  state = "won";
  audio.win();
  progress.wins += 1;
  if (!progress.bestTime || elapsed < progress.bestTime) {
    progress.bestTime = Math.round(elapsed);
  }
  saveProgress();
  $("win-stats").innerHTML =
    `Time: <strong>${formatTime(elapsed)}</strong>` +
    (progress.bestTime ? ` &nbsp;•&nbsp; Best: <strong>${formatTime(progress.bestTime)}</strong>` : "") +
    `<br />Escapes this run: <strong>${escapesThisRun}</strong>` +
    `<br />Words learned: <strong>${progress.mastered.length} / ${WORDS.length}</strong>`;
  els.win.classList.remove("hidden");
}

/* ============================== Entity AI ============================== */
// Breadth-first path over the maze grid, so entities reliably hunt
// around walls instead of getting stuck on them.
function findPath(fromX, fromZ, toX, toZ) {
  const start = {
    cx: Math.floor(fromX / CELL + MAP_W / 2),
    cz: Math.floor(fromZ / CELL + MAP_H / 2),
  };
  const goal = {
    cx: Math.floor(toX / CELL + MAP_W / 2),
    cz: Math.floor(toZ / CELL + MAP_H / 2),
  };
  const key = (cx, cz) => cz * MAP_W + cx;
  const cameFrom = new Map([[key(start.cx, start.cz), null]]);
  const queue = [start];
  while (queue.length) {
    const cur = queue.shift();
    if (cur.cx === goal.cx && cur.cz === goal.cz) break;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.cx + dx;
      const nz = cur.cz + dz;
      if (nx < 0 || nz < 0 || nx >= MAP_W || nz >= MAP_H) continue;
      if (MAP[nz][nx] === "#" || cameFrom.has(key(nx, nz))) continue;
      cameFrom.set(key(nx, nz), cur);
      queue.push({ cx: nx, cz: nz });
    }
  }
  if (!cameFrom.has(key(goal.cx, goal.cz))) return [];
  const cells = [];
  let cur = goal;
  while (cur && !(cur.cx === start.cx && cur.cz === start.cz)) {
    cells.push(cellToWorld(cur.cx, cur.cz));
    cur = cameFrom.get(key(cur.cx, cur.cz));
  }
  return cells.reverse();
}

function updateEntity(e, dt, t) {
  if (e.banishTimer > 0) {
    e.banishTimer -= dt;
    if (e.banishTimer <= 0) {
      // Respawn at the far spawn point.
      e.pos.x = e.spawn.x;
      e.pos.z = e.spawn.z;
      e.mesh.visible = true;
    }
    return Infinity;
  }
  if (e.stunTimer > 0) {
    e.stunTimer -= dt;
    animateEntity(e.type.id, e.mesh, t, false);
    e.mesh.position.set(e.pos.x, 0, e.pos.z);
    return Math.hypot(player.x - e.pos.x, player.z - e.pos.z);
  }

  const dx = player.x - e.pos.x;
  const dz = player.z - e.pos.z;
  const dist = Math.hypot(dx, dz);
  e.phaseTimer += dt;

  let speed = e.type.speed;
  let moving = true;

  if (e.type.id === "smiler") {
    // Stutter-step: freeze, then lurch forward.
    const cycle = e.phaseTimer % 1.5;
    moving = cycle < 0.55;
    speed = 4.6;
  } else if (e.type.id === "hound") {
    // Sprint, then stop to rest and pant.
    const cycle = e.phaseTimer % 9;
    moving = cycle < 6;
  } else if (e.type.id === "partygoer") {
    // Only moves while unobserved.
    const fx = -Math.sin(player.yaw);
    const fz = -Math.cos(player.yaw);
    const dot = dist > 0.01 ? (fx * -dx + fz * -dz) / dist : 1;
    const observed = dot > 0.45 && dist < 30; // within ~63° of view centre
    moving = !observed;
  } else if (e.type.id === "bacteria") {
    // Erratic heading jitter.
    e.headingJitter = Math.sin(t * 2.7 + e.spawn.x) * 0.45;
  }

  if (moving && dist > 0.05) {
    // Follow a BFS path to the player, refreshed twice a second.
    e.pathTimer = (e.pathTimer || 0) - dt;
    if (e.pathTimer <= 0 || !e.path || e.path.length === 0) {
      e.path = findPath(e.pos.x, e.pos.z, player.x, player.z);
      e.pathTimer = 0.5;
    }
    let target = { x: player.x, z: player.z };
    if (e.path.length > 1) {
      target = e.path[0];
      if (Math.hypot(target.x - e.pos.x, target.z - e.pos.z) < 0.7) {
        e.path.shift();
        target = e.path[0] || target;
      }
    }
    const angle =
      Math.atan2(target.x - e.pos.x, target.z - e.pos.z) +
      (e.type.id === "bacteria" ? e.headingJitter * 0.4 : 0);
    const step = speed * dt;
    moveWithCollision(e.pos, Math.sin(angle) * step, Math.cos(angle) * step, 0.45);
  }

  e.mesh.position.set(e.pos.x, 0, e.pos.z);
  e.mesh.rotation.y = Math.atan2(dx, dz);
  animateEntity(e.type.id, e.mesh, t, moving);
  return dist;
}

/* ============================== Main loop ============================== */
const clock = new THREE.Clock();
let hudClock = 0;

function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener("resize", resize);
resize();

function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;

  // Flickering panels.
  for (const panel of panels) {
    if (panel.kind === "flicker") {
      const on = Math.sin(t * 23 + panel.phase) + Math.sin(t * 7.7 + panel.phase * 2) > -0.4
        && Math.random() > 0.06;
      panel.mat.color.setHex(on ? 0xfff6cf : 0x4a4226);
    }
  }

  // Random blackouts while playing.
  if (state === "playing") {
    blackoutTimer -= dt;
    if (blackoutTimer <= 0) {
      blackoutLeft = 0.5 + Math.random() * 0.9;
      blackoutTimer = 16 + Math.random() * 20;
      audio.clank();
    }
  }
  if (blackoutLeft > 0) {
    blackoutLeft -= dt;
    els.blackout.style.opacity = "0.88";
    ambient.intensity = 0.05;
  } else {
    els.blackout.style.opacity = "0";
    ambient.intensity = 0.32;
  }

  if (state === "playing") {
    elapsed += dt;
    graceTimer = Math.max(0, graceTimer - dt);
    if (toastTimer > 0) {
      toastTimer -= dt;
      if (toastTimer <= 0) els.toast.classList.add("hidden");
    }

    // --- Player movement ---
    let moveX = 0;
    let moveZ = 0;
    if (keysDown.has("KeyW") || keysDown.has("ArrowUp")) moveZ -= 1;
    if (keysDown.has("KeyS") || keysDown.has("ArrowDown")) moveZ += 1;
    if (keysDown.has("KeyA") || keysDown.has("ArrowLeft")) moveX -= 1;
    if (keysDown.has("KeyD") || keysDown.has("ArrowRight")) moveX += 1;
    if (joy.active) {
      moveX += joy.x;
      moveZ += joy.y;
    }
    const mag = Math.hypot(moveX, moveZ);
    if (mag > 0.08) {
      const running =
        keysDown.has("ShiftLeft") || keysDown.has("ShiftRight") || mag > 0.92;
      const speed = (running ? 5.6 : 4.0) * Math.min(1, mag);
      const sin = Math.sin(player.yaw);
      const cos = Math.cos(player.yaw);
      // Forward is -Z in camera space; rotate input by yaw.
      // Camera forward is (-sin yaw, -cos yaw); W / joystick-up gives moveZ=-1.
      const wx = (moveX * cos + moveZ * sin) / (mag || 1);
      const wz = (-moveX * sin + moveZ * cos) / (mag || 1);
      moveWithCollision(player, wx * speed * dt, wz * speed * dt, 0.42);
      stepAcc += speed * dt;
      if (stepAcc >= (running ? 2.7 : 2.1)) {
        stepAcc = 0;
        audio.footstep(running);
      }
    }

    // --- Keys ---
    for (const key of keyObjects) {
      if (key.taken) continue;
      key.mesh.rotation.y = t * 2.2;
      key.mesh.position.y = 1.3 + Math.sin(t * 2.6 + key.x) * 0.14;
      if (Math.hypot(player.x - key.x, player.z - key.z) < 1.35) {
        key.taken = true;
        key.mesh.visible = false;
        keysCollected += 1;
        audio.keyPickup();
        toast(
          keysCollected < 3
            ? `Golden key! ${keysCollected} / 3 🗝️`
            : "All 3 keys! Get to the EXIT door! 🚪"
        );
        updateHud();
      }
    }

    // --- Exit ---
    const exitDist = Math.hypot(player.x - starts.exit.x, player.z - starts.exit.z);
    if (exitDist < 1.7) {
      if (keysCollected >= 3) {
        winGame();
      } else if (toastTimer <= 0) {
        toast(`Locked! You need ${3 - keysCollected} more golden key${3 - keysCollected > 1 ? "s" : ""}. 🔒`);
      }
    }

    // --- Entities ---
    let nearest = Infinity;
    for (const e of entities) {
      const dist = updateEntity(e, dt, t);
      nearest = Math.min(nearest, dist);
      if (dist < 1.25 && graceTimer <= 0 && state === "playing") {
        openQuiz(e);
      }
    }
    audio.update(dt, nearest);
    // Heart icon: beats faster, bigger and brighter as the nearest mob closes in.
    {
      const closeness = nearest < 20 ? 1 - Math.max(0, nearest) / 20 : 0;
      const bpm = 55 + closeness * 105; // calm 55 -> panicked 160
      heartPhase += (dt * bpm) / 60;
      const pulse = Math.pow(Math.max(0, Math.sin(heartPhase * Math.PI * 2)), 3);
      const scale = 1 + closeness * 0.25 + pulse * (0.18 + closeness * 0.4);
      els.heart.style.transform = `scale(${scale.toFixed(3)})`;
      els.heart.style.opacity = String(0.35 + closeness * 0.65);
    }
    els.danger.style.opacity = String(
      nearest < 13 ? Math.min(0.9, (1 - nearest / 13) * (0.75 + Math.sin(t * 6) * 0.25)) : 0
    );

    // --- Compass toward nearest key, or the exit ---
    let target = null;
    let label = "key";
    for (const key of keyObjects) {
      if (key.taken) continue;
      const d = Math.hypot(key.x - player.x, key.z - player.z);
      if (!target || d < target.d) target = { x: key.x, z: key.z, d };
    }
    if (!target) {
      target = { x: starts.exit.x, z: starts.exit.z };
      label = "exit";
    }
    const fx = -Math.sin(player.yaw);
    const fz = -Math.cos(player.yaw);
    const tx = target.x - player.x;
    const tz = target.z - player.z;
    const tLen = Math.hypot(tx, tz) || 1;
    const dot = (fx * tx + fz * tz) / tLen;
    const crossY = fz * tx - fx * tz;
    const signed = Math.atan2(-crossY / tLen, dot);
    els.compassArrow.style.transform = `rotate(${(signed * 180) / Math.PI - 90}deg)`;
    els.compassLabel.textContent = label;

    hudClock += dt;
    if (hudClock > 0.25) {
      hudClock = 0;
      els.timer.textContent = formatTime(elapsed);
    }
  } else {
    // Idle animation behind menus.
    for (const e of entities) {
      e.mesh.position.set(e.pos.x, 0, e.pos.z);
      animateEntity(e.type.id, e.mesh, t, false);
    }
    for (const key of keyObjects) {
      if (!key.taken) key.mesh.rotation.y = t * 2.2;
    }
    els.danger.style.opacity = "0";
  }

  // Camera + flashlight follow the player (gentle head-bob while playing).
  const bob = state === "playing" ? Math.sin(t * 7) * 0.035 : 0;
  camera.position.set(player.x, 1.62 + bob, player.z);
  camera.rotation.order = "YXZ";
  camera.rotation.y = player.yaw;
  camera.rotation.x = player.pitch;
  flashlight.position.copy(camera.position);
  const lookDir = new THREE.Vector3();
  camera.getWorldDirection(lookDir);
  flashlight.target.position.copy(camera.position).add(lookDir.multiplyScalar(10));
  // Flashlight flickers faintly, worse during blackouts.
  flashlight.intensity = blackoutLeft > 0
    ? 26 + Math.random() * 22
    : 58 + Math.sin(t * 31) * 2.5;

  renderer.render(scene, camera);
}
frame();

/* ============================== UI wiring ============================== */
$("dossier").innerHTML = ENTITY_TYPES.map(
  (e) => `<div class="dossier-entry"><strong>${e.name}</strong> — ${e.lore}</div>`
).join("");

function refreshProgressNote() {
  const parts = [];
  if (progress.mastered.length) parts.push(`Words learned: ${progress.mastered.length} / ${WORDS.length}`);
  if (progress.escapes) parts.push(`Escapes: ${progress.escapes}`);
  if (progress.bestTime) parts.push(`Best escape: ${formatTime(progress.bestTime)}`);
  $("progress-note").textContent = parts.join("  •  ");
}
refreshProgressNote();
updateHud();

$("start-btn").addEventListener("click", () => {
  audio.start();
  resetRun();
  els.start.classList.add("hidden");
  els.hud.classList.remove("hidden");
  els.touch.classList.remove("hidden");
  state = "playing";
  toast("Find 3 golden keys. Don't let them catch you…", 3.4);
});

$("again-btn").addEventListener("click", () => {
  audio.start();
  resetRun();
  els.win.classList.add("hidden");
  state = "playing";
  toast("Back into Level 0… find the keys!", 3);
});

$("mute-btn").addEventListener("click", (e) => {
  audio.setMuted(!audio.muted);
  e.currentTarget.textContent = audio.muted ? "🔇" : "🔊";
});
