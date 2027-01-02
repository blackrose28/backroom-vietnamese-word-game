// Escape the Backrooms — three stages:
//   Stage 1 "Level 0": find 3 golden keys, reach the EXIT door.
//   Stage 2 "Odyssey 9 — Jupiter, 2011": find 3 power cells, power
//   the escape pod, while the Keis hunt the ship's corridors.
//   Stage 3 "Level 922 — The Escherian Stairwell": climb the long
//   bright spiral staircase, collect 3 brass floor tokens, and
//   leave by the floor that should not be there: 94.
// A first-person three.js game. When an entity catches you, answer
// a Vietnamese word quiz to break free. All UI is English except
// the quiz itself.

import * as THREE from "three";
import { WORDS } from "./words.js";
import { ENTITY_TYPES, KEIS_TYPES, STAIRS_TYPES, animateEntity } from "./entities.js";
import { GameAudio } from "./audio.js";

/* ============================== Mazes ============================== */
// # wall, . floor, P player start, K golden key / C power cell,
// E exit door / escape pod. Both stages share the grid size so the
// collision, pathfinding and camera code work unchanged.
const MAP_LEVEL0 = [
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

// The Odyssey 9: ship corridors and rooms. Airlock start west,
// escape pod east, power cells scattered through the ship.
const MAP_ODYSSEY = [
  "########################",
  "#P....##......##...C...#",
  "#.....##......##.......#",
  "#..#......##......#....#",
  "#..#..#...##..#...#..#.#",
  "#.....#.......#...#....#",
  "###.#######.#####.####.#",
  "#......#......#....#...#",
  "#..##..#..C...#..#.#.#.#",
  "#..##.....#...#....#...#",
  "#......#..#...##.#####.#",
  "#.####.#..#......#.....#",
  "#....#....#####..#..#..#",
  "#..#......#...#.....#E.#",
  "#..#..C...#...#..#.....#",
  "#......#......#....#...#",
  "########################",
];

let MAP = MAP_LEVEL0; // current stage's grid
const CELL = 4;
const WALL_H = 3.4;
const MAP_W = MAP_LEVEL0[0].length;
const MAP_H = MAP_LEVEL0.length;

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
  const fresh = {
    mastered: [], misses: {}, hits: {}, escapes: 0, wins: 0, bestTime: null,
    lastStage: "level0",
    stages: {
      level0: { wins: 0, bestTime: null },
      odyssey: { wins: 0, bestTime: null },
      stairs: { wins: 0, bestTime: null },
    },
  };
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const p = {
        ...fresh,
        mastered: Array.isArray(parsed.mastered) ? parsed.mastered : [],
        misses: parsed.misses && typeof parsed.misses === "object" ? parsed.misses : {},
        hits: parsed.hits && typeof parsed.hits === "object" ? parsed.hits : {},
        escapes: parsed.escapes || 0,
        wins: parsed.wins || 0,
        bestTime: parsed.bestTime || null,
        lastStage: ["odyssey", "stairs"].includes(parsed.lastStage) ? parsed.lastStage : "level0",
        stages: {
          level0: { wins: 0, bestTime: null, ...(parsed.stages?.level0 || {}) },
          odyssey: { wins: 0, bestTime: null, ...(parsed.stages?.odyssey || {}) },
          stairs: { wins: 0, bestTime: null, ...(parsed.stages?.stairs || {}) },
        },
      };
      // Old saves only had top-level wins/bestTime — those were Level 0.
      if (!parsed.stages) {
        p.stages.level0.wins = p.wins;
        p.stages.level0.bestTime = p.bestTime;
      }
      return p;
    }
  } catch {
    /* localStorage unavailable — play without saving */
  }
  return fresh;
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

/* ---------- Stage 1: Level 0 ---------- */
// Builds the whole stage into a group so stages can be swapped by
// toggling visibility. Returns everything the game loop needs.
function buildLevel0() {
  const group = new THREE.Group();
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
      group.add(wall);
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
group.add(floor);

const ceiling = new THREE.Mesh(
  new THREE.PlaneGeometry(MAP_W * CELL, MAP_H * CELL),
  new THREE.MeshStandardMaterial({ map: ceilingTex, roughness: 1 })
);
ceiling.rotation.x = Math.PI / 2;
ceiling.position.y = WALL_H;
group.add(ceiling);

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
    group.add(panel);
    panels.push({ mat, kind, phase: Math.random() * 100, onColor: 0xfff6cf, offColor: 0x4a4226 });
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
  group.add(box);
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
  group.add(puddle);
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
  group.add(mesh);
  return { mesh, x, z, taken: false, baseY: 1.3 };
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
  group.add(exitGroup);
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
  group.add(mesh);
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

  return { group, starts, keyObjects, entities, panels };
}

/* ---------- Stage 2: Odyssey 9 — Jupiter, 2011 ---------- */
// A spaceship interior: dark metal panels, red emergency lights,
// portholes looking out at Jupiter and Callisto. The Keis hunt here.
function buildOdyssey() {
  const group = new THREE.Group();
  const starts = { player: null, keys: [], exit: null };

  /* ----- Procedural ship textures ----- */
  const hullTex = makeTexture(256, (g, s) => {
    g.fillStyle = "#3d444c";
    g.fillRect(0, 0, s, s);
    // Panel plates with seams and rivets.
    for (let y = 0; y < 2; y++) {
      for (let x = 0; x < 2; x++) {
        const px = x * 128, py = y * 128;
        g.fillStyle = (x + y) % 2 ? "#434b54" : "#394048";
        g.fillRect(px + 3, py + 3, 122, 122);
        g.strokeStyle = "rgba(12,14,17,0.9)";
        g.lineWidth = 3;
        g.strokeRect(px + 3, py + 3, 122, 122);
        g.fillStyle = "#20242a";
        for (const [rx, ry] of [[14, 14], [114, 14], [14, 114], [114, 114], [64, 14], [64, 114]]) {
          g.beginPath();
          g.arc(px + rx, py + ry, 4, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = "#6a737d";
          g.beginPath();
          g.arc(px + rx - 1, py + ry - 1, 1.6, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = "#20242a";
        }
      }
    }
    // Grime streaks and a worn red stripe with warning chevrons.
    for (let i = 0; i < 18; i++) {
      g.fillStyle = `rgba(16,18,20,${0.08 + Math.random() * 0.16})`;
      g.fillRect(Math.random() * s, 0, 3 + Math.random() * 9, s);
    }
    g.fillStyle = "#7e1f16";
    g.fillRect(0, s - 44, s, 18);
    g.fillStyle = "#c8b13a";
    for (let x = -20; x < s; x += 36) {
      g.beginPath();
      g.moveTo(x, s - 8);
      g.lineTo(x + 18, s - 26);
      g.lineTo(x + 30, s - 26);
      g.lineTo(x + 12, s - 8);
      g.fill();
    }
  });

  const deckTex = makeTexture(256, (g, s) => {
    g.fillStyle = "#2c3138";
    g.fillRect(0, 0, s, s);
    // Grating: rows of dark slots with a metal lip.
    for (let y = 10; y < s; y += 32) {
      for (let x = 10; x < s; x += 32) {
        g.fillStyle = "#15181c";
        g.fillRect(x, y, 20, 9);
        g.fillStyle = "rgba(150,160,170,0.35)";
        g.fillRect(x, y + 9, 20, 2);
      }
    }
    g.strokeStyle = "rgba(10,12,14,0.9)";
    g.lineWidth = 4;
    g.strokeRect(0, 0, s, s);
    for (let i = 0; i < 10; i++) {
      const x = Math.random() * s, y = Math.random() * s, r = 16 + Math.random() * 44;
      const grad = g.createRadialGradient(x, y, 2, x, y, r);
      grad.addColorStop(0, "rgba(8,9,11,0.5)");
      grad.addColorStop(1, "rgba(8,9,11,0)");
      g.fillStyle = grad;
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }
  });
  deckTex.repeat.set(MAP_W, MAP_H);

  const shipCeilingTex = makeTexture(256, (g, s) => {
    g.fillStyle = "#262b31";
    g.fillRect(0, 0, s, s);
    g.strokeStyle = "rgba(8,10,12,0.9)";
    g.lineWidth = 5;
    g.strokeRect(4, 4, s - 8, s - 8);
    g.strokeRect(52, 52, s - 104, s - 104);
    // Vent slats in the middle — things move through the vents.
    g.fillStyle = "#111418";
    for (let y = 86; y < 176; y += 16) g.fillRect(76, y, 104, 8);
    g.fillStyle = "#454d56";
    for (const [rx, ry] of [[18, 18], [s - 18, 18], [18, s - 18], [s - 18, s - 18]]) {
      g.beginPath();
      g.arc(rx, ry, 5, 0, Math.PI * 2);
      g.fill();
    }
  });
  shipCeilingTex.repeat.set(MAP_W, MAP_H);

  // Painted ship signs and scrawled warnings.
  const signTex = (text, { fg = "#d7dee6", bg = "#22272e", accent = "#c0392b", font = 54 } = {}) =>
    makeTexture(512, (g, s) => {
      g.fillStyle = bg;
      g.fillRect(0, 0, s, s);
      g.strokeStyle = accent;
      g.lineWidth = 10;
      g.strokeRect(14, 14, s - 28, s - 28);
      g.font = `bold ${font}px Arial`;
      g.textAlign = "center";
      g.fillStyle = fg;
      const lines = text.split("\n");
      lines.forEach((line, i) =>
        g.fillText(line, s / 2, s / 2 + (i - (lines.length - 1) / 2) * (font + 14) + font * 0.36)
      );
      for (let i = 0; i < 14; i++) {
        g.fillStyle = `rgba(10,11,13,${0.1 + Math.random() * 0.25})`;
        g.fillRect(Math.random() * s, Math.random() * s, 4 + Math.random() * 26, 3 + Math.random() * 8);
      }
    });

  // What is outside the portholes: Jupiter's bands and Great Red
  // Spot, icy Callisto, and plain starfield.
  const spaceTex = (kind) =>
    makeTexture(512, (g, s) => {
      g.fillStyle = "#02030a";
      g.fillRect(0, 0, s, s);
      for (let i = 0; i < 420; i++) {
        g.fillStyle = `rgba(255,255,255,${0.25 + Math.random() * 0.75})`;
        const r = Math.random() < 0.06 ? 2.2 : 1.1;
        g.beginPath();
        g.arc(Math.random() * s, Math.random() * s, r, 0, Math.PI * 2);
        g.fill();
      }
      if (kind === "jupiter") {
        const cx = s * 0.62, cy = s * 0.52, r = s * 0.46;
        g.save();
        g.beginPath();
        g.arc(cx, cy, r, 0, Math.PI * 2);
        g.clip();
        const bands = ["#c8a878", "#e6d3ae", "#b98d5f", "#e9dcbc", "#c39a68", "#dfc9a0", "#a87f52", "#e2cfa8"];
        bands.forEach((color, i) => {
          g.fillStyle = color;
          const y = cy - r + (i * 2 * r) / bands.length;
          g.fillRect(cx - r, y, 2 * r, (2 * r) / bands.length + 2);
          // Wavy band edges.
          g.beginPath();
          for (let x = cx - r; x <= cx + r; x += 16) {
            const yy = y + Math.sin(x * 0.03 + i * 2.1) * 7;
            x === cx - r ? g.moveTo(x, yy) : g.lineTo(x, yy);
          }
          g.lineTo(cx + r, y + 16);
          g.lineTo(cx - r, y + 16);
          g.fill();
        });
        // Great Red Spot.
        g.fillStyle = "#c2543a";
        g.beginPath();
        g.ellipse(cx + r * 0.25, cy + r * 0.34, r * 0.3, r * 0.17, 0, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = "rgba(226,140,105,0.8)";
        g.beginPath();
        g.ellipse(cx + r * 0.25, cy + r * 0.34, r * 0.19, r * 0.1, 0, 0, Math.PI * 2);
        g.fill();
        // Night side shading.
        const shade = g.createLinearGradient(cx - r, 0, cx + r, 0);
        shade.addColorStop(0, "rgba(0,0,5,0.88)");
        shade.addColorStop(0.45, "rgba(0,0,5,0.25)");
        shade.addColorStop(0.75, "rgba(0,0,5,0)");
        g.fillStyle = shade;
        g.fillRect(cx - r, cy - r, 2 * r, 2 * r);
        g.restore();
      } else if (kind === "callisto") {
        const cx = s * 0.4, cy = s * 0.42, r = s * 0.3;
        const grad = g.createRadialGradient(cx - r * 0.4, cy - r * 0.4, r * 0.1, cx, cy, r);
        grad.addColorStop(0, "#cfd6da");
        grad.addColorStop(0.7, "#8d979e");
        grad.addColorStop(1, "#3c434a");
        g.fillStyle = grad;
        g.beginPath();
        g.arc(cx, cy, r, 0, Math.PI * 2);
        g.fill();
        // Craters.
        for (let i = 0; i < 46; i++) {
          const a = Math.random() * Math.PI * 2;
          const d = Math.sqrt(Math.random()) * r * 0.88;
          const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d;
          const cr = 3 + Math.random() * 13;
          g.fillStyle = "rgba(52,58,64,0.55)";
          g.beginPath();
          g.arc(x, y, cr, 0, Math.PI * 2);
          g.fill();
          g.strokeStyle = "rgba(230,238,242,0.5)";
          g.lineWidth = 1.6;
          g.beginPath();
          g.arc(x, y, cr, Math.PI * 0.9, Math.PI * 1.7);
          g.stroke();
        }
      }
    });

  /* ----- Walls, deck, ceiling ----- */
  const hullMat = new THREE.MeshStandardMaterial({ map: hullTex, roughness: 0.75, metalness: 0.45 });
  const wallGeo = new THREE.BoxGeometry(CELL, WALL_H, CELL);
  for (let cz = 0; cz < MAP_H; cz++) {
    for (let cx = 0; cx < MAP_W; cx++) {
      const ch = MAP[cz][cx];
      const { x, z } = cellToWorld(cx, cz);
      if (ch === "#") {
        const wall = new THREE.Mesh(wallGeo, hullMat);
        wall.position.set(x, WALL_H / 2, z);
        group.add(wall);
      } else if (ch === "P") starts.player = { x, z };
      else if (ch === "C") starts.keys.push({ x, z });
      else if (ch === "E") starts.exit = { x, z };
    }
  }

  const deck = new THREE.Mesh(
    new THREE.PlaneGeometry(MAP_W * CELL, MAP_H * CELL),
    new THREE.MeshStandardMaterial({ map: deckTex, roughness: 0.6, metalness: 0.55 })
  );
  deck.rotation.x = -Math.PI / 2;
  group.add(deck);

  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(MAP_W * CELL, MAP_H * CELL),
    new THREE.MeshStandardMaterial({ map: shipCeilingTex, roughness: 0.85, metalness: 0.4 })
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = WALL_H;
  group.add(ceiling);

  // Emergency light panels: red, flickering or dead. A few real
  // red point lights wash the main corridors.
  const panels = [];
  const panelGeo = new THREE.PlaneGeometry(2.2, 0.7);
  for (let cz = 1; cz < MAP_H - 1; cz++) {
    for (let cx = 1; cx < MAP_W - 1; cx++) {
      if (MAP[cz][cx] === "#" || (cx + cz) % 2 !== 0) continue;
      const { x, z } = cellToWorld(cx, cz);
      const roll = Math.random();
      const kind = roll < 0.25 ? "dead" : roll < 0.62 ? "flicker" : "on";
      const mat = new THREE.MeshBasicMaterial({
        color: kind === "dead" ? 0x2a0f0c : 0xff4a38,
      });
      const panel = new THREE.Mesh(panelGeo, mat);
      panel.rotation.x = Math.PI / 2;
      panel.position.set(x, WALL_H - 0.03, z);
      group.add(panel);
      panels.push({ mat, kind, phase: Math.random() * 100, onColor: 0xff4a38, offColor: 0x38120d });
    }
  }
  for (const [cx, cz] of [[4, 2], [12, 8], [20, 13]]) {
    const { x, z } = cellToWorld(cx, cz);
    const light = new THREE.PointLight(0xff3524, 14, 17, 1.7);
    light.position.set(x, WALL_H - 0.5, z);
    group.add(light);
  }

  /* ----- Portholes and signs on wall faces ----- */
  // dir: which way the plane faces (toward the corridor).
  function wallPlane(tex, cx, cz, dir, w = 2.7, h = 1.9, y = 1.85) {
    const { x, z } = cellToWorld(cx, cz);
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: tex })
    );
    const off = CELL / 2 + 0.03;
    if (dir === "S") mesh.position.set(x, y, z + off);
    else if (dir === "N") { mesh.position.set(x, y, z - off); mesh.rotation.y = Math.PI; }
    else if (dir === "E") { mesh.position.set(x + off, y, z); mesh.rotation.y = Math.PI / 2; }
    else { mesh.position.set(x - off, y, z); mesh.rotation.y = -Math.PI / 2; }
    group.add(mesh);
    return mesh;
  }
  function porthole(kind, cx, cz, dir) {
    wallPlane(spaceTex(kind), cx, cz, dir, 2.9, 2.1);
    // Chunky round frame over the rectangular view.
    const { x, z } = cellToWorld(cx, cz);
    const frame = new THREE.Mesh(
      new THREE.TorusGeometry(0.92, 0.13, 10, 28),
      new THREE.MeshStandardMaterial({ color: 0x59626c, metalness: 0.8, roughness: 0.4 })
    );
    const off = CELL / 2 + 0.08;
    if (dir === "S") frame.position.set(x, 1.85, z + off);
    else if (dir === "N") frame.position.set(x, 1.85, z - off);
    else if (dir === "E") { frame.position.set(x + off, 1.85, z); frame.rotation.y = Math.PI / 2; }
    else { frame.position.set(x - off, 1.85, z); frame.rotation.y = Math.PI / 2; }
    group.add(frame);
  }
  // North hull windows over the top corridor; south hull below.
  porthole("jupiter", 9, 0, "S");
  porthole("stars", 15, 0, "S");
  porthole("callisto", 20, 0, "S");
  porthole("jupiter", 5, 16, "N");
  porthole("stars", 18, 16, "N");

  wallPlane(signTex("ODYSSEY 9", { font: 76 }), 3, 0, "S", 3.2, 1.5, 2.1);
  wallPlane(signTex("AIRLOCK →", { accent: "#c8b13a" }), 6, 3, "W", 2.6, 1.3);
  wallPlane(signTex("ESCAPE POD →", { fg: "#ffd75e", accent: "#c8b13a", font: 48 }), 17, 11, "S", 3.0, 1.4);
  wallPlane(signTex("07:30", { fg: "#ff6a55", font: 110 }), 14, 9, "W", 2.2, 1.3);
  wallPlane(signTex("NO SIGNAL", { fg: "#ff6a55" }), 7, 10, "E", 2.6, 1.3);
  wallPlane(
    signTex("keis keis keis", { fg: "#d8cfb8", bg: "#2b3038", accent: "#2b3038", font: 52 }),
    12, 6, "S", 3.0, 1.3
  );
  wallPlane(signTex("DO NOT\nANSWER", { fg: "#ff6a55", font: 56 }), 16, 6, "N", 2.4, 1.7);

  /* ----- Props: lockers, crates, barrels, ceiling pipes ----- */
  const lockerMat = new THREE.MeshStandardMaterial({ color: 0x46525e, metalness: 0.6, roughness: 0.55 });
  function locker(name, cx, cz, dx, dz, rotY) {
    const { x, z } = cellToWorld(cx, cz);
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.15, 0.55), lockerMat);
    box.position.set(x + dx, 1.08, z + dz);
    box.rotation.y = rotY;
    group.add(box);
    const label = new THREE.Mesh(
      new THREE.PlaneGeometry(0.8, 0.34),
      new THREE.MeshBasicMaterial({ map: signTex(name, { font: 92, accent: "#46525e" }) })
    );
    label.position.set(
      x + dx + Math.sin(rotY) * 0.29, 1.72, z + dz + Math.cos(rotY) * 0.29
    );
    label.rotation.y = rotY;
    group.add(label);
  }
  locker("BAKER", 2, 1, -1.2, -1.55, 0);
  locker("ALGO", 3, 1, -0.1, -1.55, 0);
  locker("CREW", 4, 1, 1.0, -1.55, 0);
  locker("BAKER", 20, 15, 0.6, 1.55, Math.PI);

  const crateMat = new THREE.MeshStandardMaterial({ color: 0x4c5548, metalness: 0.35, roughness: 0.8 });
  for (let i = 0; i < 12; i++) {
    const cx = 1 + Math.floor(Math.random() * (MAP_W - 2));
    const cz = 1 + Math.floor(Math.random() * (MAP_H - 2));
    const { x, z } = cellToWorld(cx, cz);
    if (MAP[cz][cx] === "#") continue;
    const size = 0.7 + Math.random() * 0.6;
    const crate = new THREE.Mesh(new THREE.BoxGeometry(size, size, size), crateMat);
    crate.position.set(x + (Math.random() - 0.5) * 1.6, size / 2, z + (Math.random() - 0.5) * 1.6);
    crate.rotation.y = Math.random() * Math.PI;
    group.add(crate);
  }
  const barrelMat = new THREE.MeshStandardMaterial({ color: 0x6e3b2a, metalness: 0.55, roughness: 0.6 });
  for (const [cx, cz] of [[8, 5], [15, 13], [2, 10], [20, 5]]) {
    if (MAP[cz][cx] === "#") continue;
    const { x, z } = cellToWorld(cx, cz);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.15, 16), barrelMat);
    barrel.position.set(x + 1.1, 0.58, z - 1.1);
    group.add(barrel);
  }
  // Pipes running along the ceiling of the long corridors.
  const pipeMat = new THREE.MeshStandardMaterial({ color: 0x707a84, metalness: 0.85, roughness: 0.35 });
  for (const cz of [1, 8, 15]) {
    const { z } = cellToWorld(0, cz);
    for (const dz of [-1.15, -0.82]) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, MAP_W * CELL, 10), pipeMat);
      pipe.rotation.z = Math.PI / 2;
      pipe.position.set(0, WALL_H - 0.32, z + dz);
      group.add(pipe);
    }
  }

  /* ----- Power cells ----- */
  function buildPowerCell() {
    const cell = new THREE.Group();
    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(0.17, 0.17, 0.62, 16),
      new THREE.MeshStandardMaterial({
        color: 0x9feaff, emissive: 0x1d9ec4, emissiveIntensity: 1.6,
        roughness: 0.2, metalness: 0.1,
      })
    );
    const capMat = new THREE.MeshStandardMaterial({ color: 0x39414a, metalness: 0.85, roughness: 0.35 });
    const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.13, 16), capMat);
    capTop.position.y = 0.37;
    const capBottom = capTop.clone();
    capBottom.position.y = -0.37;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.035, 8, 24), capMat);
    ring.rotation.x = Math.PI / 2;
    const glow = new THREE.PointLight(0x39c6ee, 7, 8, 1.6);
    cell.add(core, capTop, capBottom, ring, glow);
    return cell;
  }
  const keyObjects = starts.keys.map(({ x, z }) => {
    const mesh = buildPowerCell();
    mesh.position.set(x, 1.15, z);
    group.add(mesh);
    return { mesh, x, z, taken: false, baseY: 1.15 };
  });

  /* ----- Escape pod hatch ----- */
  const podGroup = new THREE.Group();
  {
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(2.5, 3.1, 0.3),
      new THREE.MeshStandardMaterial({ color: 0x59626c, metalness: 0.8, roughness: 0.4 })
    );
    frame.position.y = 1.55;
    const hatch = new THREE.Mesh(
      new THREE.CylinderGeometry(1.02, 1.02, 0.18, 28),
      new THREE.MeshStandardMaterial({
        color: 0xb85a26, metalness: 0.65, roughness: 0.4,
        emissive: 0x3d1c05, emissiveIntensity: 0.7,
      })
    );
    hatch.rotation.x = Math.PI / 2;
    hatch.position.set(0, 1.5, 0.14);
    const portholeGlass = new THREE.Mesh(
      new THREE.CircleGeometry(0.34, 24),
      new THREE.MeshBasicMaterial({ map: spaceTex("jupiter") })
    );
    portholeGlass.position.set(0, 1.95, 0.25);
    const wheel = new THREE.Mesh(
      new THREE.TorusGeometry(0.34, 0.05, 8, 24),
      new THREE.MeshStandardMaterial({ color: 0xd8dee4, metalness: 0.9, roughness: 0.3 })
    );
    wheel.position.set(0, 1.15, 0.3);
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.1, 0.6),
      new THREE.MeshBasicMaterial({
        map: signTex("ESCAPE POD", { fg: "#ffd75e", accent: "#c8b13a", font: 64 }),
      })
    );
    sign.position.set(0, 3.0, 0.18);
    const podLight = new THREE.PointLight(0xffa03c, 10, 11, 1.5);
    podLight.position.set(0, 2.5, 1.4);
    podGroup.add(frame, hatch, portholeGlass, wheel, sign, podLight);
    podGroup.position.set(starts.exit.x, 0, starts.exit.z + CELL / 2 - 0.2);
    podGroup.rotation.y = Math.PI; // face into the room
    group.add(podGroup);
  }

  /* ----- The Keis ----- */
  const KEIS_SPAWNS = [
    { cx: 21, cz: 2 },   // Kei — near the first power cell
    { cx: 12, cz: 8 },   // Kei — mid-ship
    { cx: 2, cz: 13 },   // Kei — lower decks
    { cx: 21, cz: 14 },  // LOKS — guarding the escape pod
  ];
  const entities = KEIS_SPAWNS.map((cell, i) => {
    const type = i < 3 ? KEIS_TYPES[0] : KEIS_TYPES[1];
    const mesh = type.build();
    group.add(mesh);
    const spawn = cellToWorld(cell.cx, cell.cz);
    return {
      type,
      mesh,
      pos: { x: spawn.x, z: spawn.z },
      spawn,
      stunTimer: 0,
      banishTimer: 0,
      phaseTimer: Math.random() * 2,
      headingJitter: 0,
    };
  });

  return { group, starts, keyObjects, entities, panels };
}

/* ---------- Stage 3: Level 922 — The Escherian Stairwell ---------- */
// An endless brutalist spiral staircase in a bright white void.
// Floors are numbered; after 99 the signs give up and show ∞.
// The way out is the floor that should not be there: 94, at the top
// of a long climb (~14 revolutions, a few minutes with quizzes).
// Movement here is one-dimensional: `s` is arc length along the
// helix centreline, `rOff` a small sideways shift within the steps.
const STAIR = { R: 7, width: 3.2, revH: 3.2, revs: 14 };
const STAIR_REV_LEN = 2 * Math.PI * STAIR.R;
const STAIR_TOTAL_S = STAIR_REV_LEN * STAIR.revs;
const STAIR_TOTAL_H = STAIR.revH * STAIR.revs;

function helixPoint(s, rOff = 0) {
  const theta = s / STAIR.R;
  const r = STAIR.R + rOff;
  return {
    x: r * Math.cos(theta),
    y: (s / STAIR_REV_LEN) * STAIR.revH,
    z: r * Math.sin(theta),
    theta,
  };
}

// Facing direction (camera yaw) for climbing at arc length s.
const helixYaw = (s) => Math.PI - s / STAIR.R;

function buildStairs() {
  const group = new THREE.Group();

  const concreteTex = makeTexture(256, (g, sz) => {
    g.fillStyle = "#cfccc2";
    g.fillRect(0, 0, sz, sz);
    for (let i = 0; i < 5000; i++) {
      g.fillStyle = Math.random() < 0.5 ? "rgba(150,146,134,0.35)" : "rgba(232,229,218,0.4)";
      g.fillRect(Math.random() * sz, Math.random() * sz, 2, 2);
    }
    g.strokeStyle = "rgba(120,116,104,0.55)";
    g.lineWidth = 3;
    g.strokeRect(0, 0, sz, sz);
    g.beginPath();
    g.moveTo(0, sz / 2);
    g.lineTo(sz, sz / 2);
    g.stroke();
  });
  concreteTex.repeat.set(10, 3);
  const concrete = new THREE.MeshStandardMaterial({ map: concreteTex, roughness: 0.95 });
  const stepMat = new THREE.MeshStandardMaterial({ color: 0xbdb9ac, roughness: 0.95 });
  const paleMetal = new THREE.MeshStandardMaterial({
    color: 0x9aa0a4, metalness: 0.7, roughness: 0.4,
  });

  // Outer cylindrical wall, seen from inside.
  const wall = new THREE.Mesh(
    new THREE.CylinderGeometry(STAIR.R + STAIR.width / 2 + 0.25, STAIR.R + STAIR.width / 2 + 0.25, STAIR_TOTAL_H + 14, 48, 1, true),
    new THREE.MeshStandardMaterial({ map: concreteTex, roughness: 0.95, side: THREE.BackSide })
  );
  wall.position.y = STAIR_TOTAL_H / 2;
  group.add(wall);

  // Bright white-void openings in the outer wall, one per revolution.
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (let rev = 0; rev < STAIR.revs; rev++) {
    const s = (rev + 0.55) * STAIR_REV_LEN;
    const p = helixPoint(s, STAIR.width / 2 + 0.18);
    const opening = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.7), glowMat);
    opening.position.set(p.x, p.y + 1.55, p.z);
    opening.rotation.y = -Math.PI / 2 - p.theta;
    group.add(opening);
  }

  // Steps: one InstancedMesh for the whole climb.
  const stepsPerRev = 36;
  const stepCount = stepsPerRev * STAIR.revs;
  const stepGeo = new THREE.BoxGeometry(STAIR.width, 0.18, STAIR_REV_LEN / stepsPerRev + 0.12);
  const steps = new THREE.InstancedMesh(stepGeo, stepMat, stepCount);
  const m4 = new THREE.Matrix4();
  const quat = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const one = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < stepCount; i++) {
    const s = ((i + 0.5) / stepsPerRev) * STAIR_REV_LEN;
    const p = helixPoint(s);
    euler.set(0, -p.theta, 0);
    quat.setFromEuler(euler);
    m4.compose(new THREE.Vector3(p.x, p.y - 0.09, p.z), quat, one);
    steps.setMatrixAt(i, m4);
  }
  group.add(steps);

  // Bottom floor disc and the top landing.
  const bottom = new THREE.Mesh(new THREE.CircleGeometry(STAIR.R + STAIR.width / 2 + 0.25, 40), concrete);
  bottom.rotation.x = -Math.PI / 2;
  bottom.position.y = -0.02;
  group.add(bottom);
  const topP = helixPoint(STAIR_TOTAL_S);
  const landing = new THREE.Mesh(new THREE.BoxGeometry(STAIR.width + 1.2, 0.24, 4.6), stepMat);
  {
    const ahead = helixPoint(STAIR_TOTAL_S + 1.6);
    landing.position.set(ahead.x, STAIR_TOTAL_H - 0.12, ahead.z);
    landing.rotation.y = -topP.theta;
  }
  group.add(landing);

  // Inner railing: instanced posts + a tube following the helix.
  const postCount = STAIR.revs * 18;
  const posts = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.035, 0.035, 1.05, 8), paleMetal, postCount
  );
  for (let i = 0; i < postCount; i++) {
    const s = (i / postCount) * STAIR_TOTAL_S;
    const p = helixPoint(s, -STAIR.width / 2 + 0.12);
    m4.compose(new THREE.Vector3(p.x, p.y + 0.52, p.z), new THREE.Quaternion(), one);
    posts.setMatrixAt(i, m4);
  }
  group.add(posts);
  const railPoints = [];
  for (let i = 0; i <= STAIR.revs * 36; i++) {
    const s = (i / (STAIR.revs * 36)) * STAIR_TOTAL_S;
    const p = helixPoint(s, -STAIR.width / 2 + 0.12);
    railPoints.push(new THREE.Vector3(p.x, p.y + 1.05, p.z));
  }
  const rail = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPoints), STAIR.revs * 36, 0.045, 8),
    paleMetal
  );
  group.add(rail);

  // Floor-number signs on the outer wall. The numbers climb, then
  // give up: after 99 there is only ∞, until the impossible 94.
  const floorSigns = ["0", "7", "19", "34", "52", "71", "88", "99", "∞", "∞", "∞", "∞", "∞", "∞"];
  const signPlane = (text, w, h, fontPx, fg = "#33302a", bg = "#e6e2d4") => {
    const tex = makeTexture(256, (g, sz) => {
      g.fillStyle = bg;
      g.fillRect(0, 0, sz, sz);
      g.strokeStyle = "rgba(90,86,74,0.8)";
      g.lineWidth = 8;
      g.strokeRect(8, 8, sz - 16, sz - 16);
      g.font = `bold ${fontPx}px Arial`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillStyle = fg;
      const lines = text.split("\n");
      lines.forEach((line, i) =>
        g.fillText(line, sz / 2, sz / 2 + (i - (lines.length - 1) / 2) * fontPx * 1.15)
      );
    });
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    return new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: tex })
    );
  };
  floorSigns.forEach((label, rev) => {
    const s = rev * STAIR_REV_LEN + 4;
    const p = helixPoint(s, STAIR.width / 2 + 0.16);
    const sign = signPlane(label, 1.5, 1.5, label === "∞" ? 150 : 120);
    sign.position.set(p.x, p.y + 1.85, p.z);
    sign.rotation.y = -Math.PI / 2 - p.theta;
    group.add(sign);
  });
  // Lore scrawls, sparse.
  const scrawls = [
    { rev: 1, text: "IT ONLY\nGOES UP" },
    { rev: 5, text: "don't count\nthe steps" },
    { rev: 9, text: "94?" },
    { rev: 12, text: "the signs\nare lying" },
  ];
  for (const { rev, text } of scrawls) {
    const s = (rev + 0.3) * STAIR_REV_LEN;
    const p = helixPoint(s, STAIR.width / 2 + 0.16);
    const sign = signPlane(text, 1.9, 1.2, 44, "rgba(60,56,48,0.9)", "#d8d3c2");
    sign.position.set(p.x, p.y + 1.7, p.z);
    sign.rotation.y = -Math.PI / 2 - p.theta;
    group.add(sign);
  }

  // Brass floor tokens at spread revolutions; touching one opens
  // the word quiz, exactly like keys and power cells.
  const tokenS = [3.5, 7.5, 11.5].map((rev) => rev * STAIR_REV_LEN);
  const brass = new THREE.MeshStandardMaterial({
    color: 0xc9a24a, metalness: 0.85, roughness: 0.3,
    emissive: 0x5a4200, emissiveIntensity: 0.7,
  });
  const keyObjects = tokenS.map((s) => {
    const p = helixPoint(s);
    const mesh = new THREE.Group();
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.09, 24), brass);
    coin.rotation.x = Math.PI / 2;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.045, 10, 28), brass);
    const glow = new THREE.PointLight(0xffd27a, 6, 8, 1.6);
    mesh.add(coin, rim, glow);
    mesh.position.set(p.x, p.y + 1.25, p.z);
    group.add(mesh);
    return { mesh, x: p.x, y: p.y, z: p.z, s, taken: false, baseY: p.y + 1.25 };
  });

  // Exit door on the final landing, under the impossible 94 sign.
  const exitS = STAIR_TOTAL_S + 1.2;
  const exitP = helixPoint(exitS, STAIR.width / 2 - 0.4);
  const exitGroup = new THREE.Group();
  {
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(2.0, 3.0, 0.25),
      new THREE.MeshStandardMaterial({ color: 0x6b675c, roughness: 0.8 })
    );
    frame.position.y = 1.5;
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 2.7, 0.14),
      new THREE.MeshStandardMaterial({
        color: 0xf2ead2, roughness: 0.5,
        emissive: 0x8a7a4a, emissiveIntensity: 0.55,
      })
    );
    door.position.set(0, 1.35, 0.08);
    const knob = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 12, 12),
      new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: 0.9, roughness: 0.3 })
    );
    knob.position.set(0.58, 1.3, 0.2);
    const sign94 = signPlane("94", 1.3, 0.85, 130, "#7a5c00", "#fff6da");
    sign94.position.set(0, 3.35, 0.16);
    const exitLight = new THREE.PointLight(0xffe9b0, 10, 11, 1.5);
    exitLight.position.set(0, 2.4, 1.4);
    exitGroup.add(frame, door, knob, sign94, exitLight);
    exitGroup.position.set(exitP.x, STAIR_TOTAL_H, exitP.z);
    // Face back down the stairs, toward the arriving climber.
    exitGroup.rotation.y = Math.atan2(
      helixPoint(STAIR_TOTAL_S - 4).x - exitP.x,
      helixPoint(STAIR_TOTAL_S - 4).z - exitP.z
    );
    group.add(exitGroup);
  }

  const playerStartS = 10;
  const playerP = helixPoint(playerStartS);
  const starts = {
    player: { x: playerP.x, y: playerP.y, z: playerP.z, s: playerStartS, yaw: helixYaw(playerStartS) },
    keys: tokenS.map((s) => ({ s })),
    exit: { x: exitP.x, y: STAIR_TOTAL_H, z: exitP.z, s: STAIR_TOTAL_S },
  };

  // Two Insanities: one climbs up behind, one comes down from above.
  const spawnS = [0, 5 * STAIR_REV_LEN];
  const entities = STAIRS_TYPES.map((type, i) => {
    const mesh = type.build();
    group.add(mesh);
    const p = helixPoint(spawnS[i]);
    mesh.position.set(p.x, p.y, p.z);
    return {
      type,
      mesh,
      pos: { x: p.x, z: p.z },
      spawn: { x: p.x, z: p.z },
      s: spawnS[i],
      spawnS: spawnS[i],
      stunTimer: 0,
      banishTimer: 0,
      phaseTimer: Math.random() * 2,
      headingJitter: 0,
    };
  });

  return { group, starts, keyObjects, entities, panels: [] };
}

/* ============================== Stages ============================== */
// Build both stages up front; only one group is visible at a time.
// MAP must point at a stage's grid while its builder runs (wall
// checks and prop placement read it).
MAP = MAP_LEVEL0;
const level0Data = buildLevel0();
scene.add(level0Data.group);
MAP = MAP_ODYSSEY;
const odysseyData = buildOdyssey();
scene.add(odysseyData.group);
const stairsData = buildStairs();
scene.add(stairsData.group);

const STAGES = {
  level0: {
    id: "level0",
    map: MAP_LEVEL0,
    data: level0Data,
    name: "Level 0",
    title: "LEVEL 0",
    subtitle:
      "You no-clipped into the Backrooms.<br />Find <strong>3 golden keys</strong> — answer a word to take each one — reach the <strong>EXIT</strong> door, and don't get caught.",
    startBtn: "Enter Level 0",
    dossierTypes: ENTITY_TYPES,
    itemIcon: "🗝️",
    itemLabel: "key",
    exitLabel: "exit",
    objective: (n) =>
      n < 3 ? `Find ${3 - n} more golden key${3 - n > 1 ? "s" : ""}` : "Reach the EXIT door!",
    itemToast: (n) => (n < 3 ? `Golden key! ${n} / 3 🗝️` : "All 3 keys! Get to the EXIT door! 🚪"),
    lockedToast: (n) => `Locked! You need ${3 - n} more golden key${3 - n > 1 ? "s" : ""}. 🔒`,
    startToast: "Find 3 golden keys. Don't let them catch you…",
    againToast: "Back into Level 0… find the keys!",
    winTitle: "YOU ESCAPED",
    winSub: "The EXIT door closes behind you. The hum fades away… for now.",
    nextStage: "odyssey",
    nextLabel: "Next: Stage 2 — Odyssey 9 🚀",
    lighting: {
      bg: 0x3a2f14, fog: 0.018,
      ambient: 0xffe9b0, ambientIntensity: 0.9,
      hemiSky: 0xfff2c4, hemiGround: 0x6b5a30, hemiIntensity: 0.85,
      flash: 0xfff3d0,
    },
  },
  odyssey: {
    id: "odyssey",
    map: MAP_ODYSSEY,
    data: odysseyData,
    name: "Odyssey 9",
    title: "ODYSSEY 9",
    subtitle:
      "Jupiter, 2011. The ship went silent at <strong>07:30</strong>.<br />Find <strong>3 power cells</strong> — answer a word to take each one — power the <strong>ESCAPE POD</strong>, and don't answer the radio.",
    startBtn: "Board the Odyssey 9",
    dossierTypes: KEIS_TYPES,
    itemIcon: "🔋",
    itemLabel: "cell",
    exitLabel: "pod",
    objective: (n) =>
      n < 3 ? `Find ${3 - n} more power cell${3 - n > 1 ? "s" : ""}` : "Reach the ESCAPE POD!",
    itemToast: (n) => (n < 3 ? `Power cell! ${n} / 3 🔋` : "All 3 cells! Get to the ESCAPE POD! 🚀"),
    lockedToast: (n) => `No power! You need ${3 - n} more power cell${3 - n > 1 ? "s" : ""}. 🔒`,
    startToast: "Find 3 power cells. If you hear \"keis, keis\" — run…",
    againToast: "Back aboard the Odyssey 9… find the cells!",
    winTitle: "YOU ESCAPED",
    winSub: "The pod launches. Behind you, the Odyssey 9 drifts silent past Callisto…",
    nextStage: "stairs",
    nextLabel: "Next: Stage 3 — Level 922 🌀",
    lighting: {
      bg: 0x1a2436, fog: 0.016,
      ambient: 0x9db4cc, ambientIntensity: 0.85,
      hemiSky: 0xbdd2e8, hemiGround: 0x4a3a3e, hemiIntensity: 0.8,
      flash: 0xeaf2ff,
    },
  },
  stairs: {
    id: "stairs",
    map: MAP_LEVEL0, // unused: stairs movement is helix-based
    data: stairsData,
    name: "Level 922",
    title: "LEVEL 922",
    subtitle:
      "The Escherian Stairwell: a spiral staircase in a white void, and it is <strong>long</strong>.<br />Climb, take <strong>3 brass floor tokens</strong> — answer a word for each — and leave by floor <strong>94</strong>.",
    startBtn: "Start climbing",
    dossierTypes: STAIRS_TYPES,
    itemIcon: "🪙",
    itemLabel: "token",
    exitLabel: "94",
    objective: (n) =>
      n < 3 ? `Climb! Find ${3 - n} more floor token${3 - n > 1 ? "s" : ""}` : "Reach floor 94!",
    itemToast: (n) => (n < 3 ? `Floor token! ${n} / 3 🪙` : "All 3 tokens! Climb to floor 94! 🌀"),
    lockedToast: (n) => `Floor 94 will not open. You need ${3 - n} more token${3 - n > 1 ? "s" : ""}. 🔒`,
    startToast: "Climb. W / joystick up goes up the stairs…",
    againToast: "Back to floor 0… climb again!",
    winTitle: "YOU ESCAPED",
    winSub: "Floor 94 — the floor that should not exist — lets you out into the light.",
    nextStage: "level0",
    nextLabel: "Back to Stage 1 — Level 0",
    lighting: {
      bg: 0xe9e5d8, fog: 0.011,
      ambient: 0xffffff, ambientIntensity: 1.15,
      hemiSky: 0xffffff, hemiGround: 0xcfc9b8, hemiIntensity: 1.0,
      flash: 0xfff6e0, flashIntensity: 10, // bright already; torch only a fill
    },
  },
};

let currentStageId = progress.lastStage;
let starts = STAGES[currentStageId].data.starts;
let keyObjects = STAGES[currentStageId].data.keyObjects;
let entities = STAGES[currentStageId].data.entities;
let panels = STAGES[currentStageId].data.panels;
let ambientBase = STAGES[currentStageId].lighting.ambientIntensity;
let flashBase = 75;
MAP = STAGES[currentStageId].map;
level0Data.group.visible = currentStageId === "level0";
odysseyData.group.visible = currentStageId === "odyssey";
stairsData.group.visible = currentStageId === "stairs";

function setStageLighting(stage) {
  const l = stage.lighting;
  scene.background.setHex(l.bg);
  scene.fog.color.setHex(l.bg);
  scene.fog.density = l.fog;
  ambient.color.setHex(l.ambient);
  ambient.intensity = l.ambientIntensity;
  ambientBase = l.ambientIntensity;
  hemi.color.setHex(l.hemiSky);
  hemi.groundColor.setHex(l.hemiGround);
  hemi.intensity = l.hemiIntensity;
  flashlight.color.setHex(l.flash);
  flashBase = l.flashIntensity ?? 75;
}
setStageLighting(STAGES[currentStageId]);

/* ============================== Game state ============================== */
const audio = new GameAudio();
audio.setStage(currentStageId);
let state = "menu"; // menu | playing | quiz | won
const player = {
  x: starts.player.x, y: starts.player.y || 0, z: starts.player.z,
  s: starts.player.s || 0, rOff: 0, // stairs-only helix position
  yaw: starts.player.yaw ?? -Math.PI / 2, pitch: 0,
};
let keysCollected = 0;
let stepAcc = 0; // distance since last footstep sound
let heartPhase = 0;
let elapsed = 0;
let graceTimer = 0; // seconds the player cannot be caught
let blackoutTimer = 14 + Math.random() * 14;
let blackoutLeft = 0;
let lastWord = null;
let quizEntity = null;
let quizKey = null; // set when the quiz guards a key / power cell
let quizWord = null;
let quizWrongOnce = false;
let quizAnswered = false; // locks the choices once the right answer lands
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
  els.objective.textContent = STAGES[currentStageId].objective(keysCollected);
  els.wordsCount.textContent = `Words learned: ${progress.mastered.length} / ${WORDS.length}`;
}

function resetRun() {
  player.x = starts.player.x;
  player.y = starts.player.y || 0;
  player.z = starts.player.z;
  player.s = starts.player.s || 0;
  player.rOff = 0;
  player.yaw = starts.player.yaw ?? -Math.PI / 2;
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
    if (e.spawnS !== undefined) {
      e.s = e.spawnS;
      placeStairsEntity(e);
    }
    e.stunTimer = 0;
    e.banishTimer = 0;
    e.mesh.visible = true;
  }
  updateHud();
}

// Switch stage: swap the visible world, grid, entities, lighting,
// HUD and start-screen text, then reset the run.
function applyStage(stageId) {
  currentStageId = stageId;
  const stage = STAGES[stageId];
  MAP = stage.map;
  starts = stage.data.starts;
  keyObjects = stage.data.keyObjects;
  entities = stage.data.entities;
  panels = stage.data.panels;
  level0Data.group.visible = stageId === "level0";
  odysseyData.group.visible = stageId === "odyssey";
  stairsData.group.visible = stageId === "stairs";
  setStageLighting(stage);
  audio.setStage(stageId);
  progress.lastStage = stageId;
  saveProgress();
  document.body.classList.toggle("stage-odyssey", stageId === "odyssey");
  document.body.classList.toggle("stage-stairs", stageId === "stairs");
  $("stage-title").textContent = stage.title;
  $("stage-subtitle").innerHTML = stage.subtitle;
  $("start-btn").textContent = stage.startBtn;
  $("dossier").innerHTML = stage.dossierTypes
    .map((e) => `<div class="dossier-entry"><strong>${e.name}</strong> — ${e.lore}</div>`)
    .join("");
  document.querySelectorAll(".stage-btn").forEach((btn) =>
    btn.classList.toggle("selected", btn.dataset.stage === stageId)
  );
  $("keys-icon").textContent = stage.itemIcon;
  $("keys").title =
    stageId === "odyssey" ? "Power cells" : stageId === "stairs" ? "Brass floor tokens" : "Golden keys";
  resetRun();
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
  // Missed words come first, then unseen, then words with one
  // first-try hit (they need a second to count as learned).
  // Mastered words rotate last; their old misses no longer count,
  // so a once-hard word cannot starve the rest of the bank.
  const scored = WORDS.map((w) => {
    const mastered = progress.mastered.includes(w.word);
    const oneHit = !mastered && (progress.hits[w.word] || 0) >= 1;
    return {
      w,
      score:
        (mastered ? 0 : oneHit ? 60 : 100 + Math.min(progress.misses[w.word] || 0, 3) * 25) +
        Math.random() * 20 -
        (w === lastWord ? 60 : 0),
    };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored[0].w;
}

function openQuiz(entity, key = null) {
  state = "quiz";
  quizEntity = entity;
  quizKey = key;
  quizWord = pickWord();
  lastWord = quizWord;
  quizWrongOnce = false;
  quizAnswered = false;
  if (entity) audio.stinger();
  else audio.keyPickup();

  if (entity) {
    $("quiz-title").textContent = `${entity.type.name} caught you!`;
    $("quiz-lore").textContent = entity.type.lore;
  } else {
    const stage = STAGES[currentStageId];
    $("quiz-title").textContent =
      currentStageId === "level0"
        ? "A golden key! 🗝️"
        : currentStageId === "stairs"
          ? "A brass floor token! 🪙"
          : "A power cell! 🔋";
    $("quiz-lore").textContent =
      `Answer the word to take the ${stage.itemLabel}. Wrong answers just try again — no monster gets you here.`;
  }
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
  if (state !== "quiz" || quizAnswered) return;
  if (choiceIdx === quizWord.answer) {
    // Lock every choice for the 850ms celebration: a double-tap on
    // the right answer must not count as the second first-try hit
    // (that would mark the word learned from one quiz), double-count
    // an escape, or schedule closeQuiz twice.
    quizAnswered = true;
    document.querySelectorAll(".choice-btn").forEach((b) => (b.disabled = true));
    btn.classList.add("right");
    audio.correct();
    if (!quizWrongOnce && !progress.mastered.includes(quizWord.word)) {
      // Two first-try hits on separate catches count as learned,
      // so one lucky guess (1 in 4) does not mark a word done.
      progress.hits[quizWord.word] = (progress.hits[quizWord.word] || 0) + 1;
      if (progress.hits[quizWord.word] >= 2) {
        progress.mastered.push(quizWord.word);
      }
    }
    if (quizEntity) {
      progress.escapes += 1;
      escapesThisRun += 1;
    }
    saveProgress();
    $("quiz-feedback").textContent = quizEntity
      ? "You broke free! Run!"
      : currentStageId === "level0"
        ? "The key is yours! 🗝️"
        : currentStageId === "stairs"
          ? "The token is yours! 🪙"
          : "The power cell is yours! 🔋";
    setTimeout(closeQuiz, 850);
  } else {
    btn.classList.add("wrong");
    btn.disabled = true;
    quizWrongOnce = true;
    progress.misses[quizWord.word] = (progress.misses[quizWord.word] || 0) + 1;
    progress.hits[quizWord.word] = 0; // a first-try miss undoes a lucky hit
    saveProgress();
    audio.wrong();
    const hint = $("quiz-hint");
    hint.textContent = `💡 ${quizWord.hint}`;
    hint.classList.remove("hidden");
    $("quiz-feedback").textContent = "Not quite — try again!";
  }
}

function closeQuiz() {
  if (state !== "quiz") return; // idempotent: a stray second call is a no-op
  els.quiz.classList.add("hidden");
  if (quizKey) {
    // Correct answer earns the key / power cell.
    quizKey.taken = true;
    quizKey.mesh.visible = false;
    keysCollected += 1;
    audio.keyPickup();
    toast(STAGES[currentStageId].itemToast(keysCollected));
    quizKey = null;
    // Brief stun + grace so nothing catches him mid-celebration.
    for (const e of entities) e.stunTimer = Math.max(e.stunTimer, 5);
  } else {
    // Banish the catcher far away; stun the rest so he can escape.
    if (currentStageId === "stairs") {
      // Far along the helix, on the side it came from if possible.
      const dir = quizEntity.s <= player.s ? -1 : 1;
      let target = THREE.MathUtils.clamp(player.s + dir * 130, 0, STAIR_TOTAL_S);
      if (Math.abs(target - player.s) < 45) {
        target = THREE.MathUtils.clamp(player.s - dir * 130, 0, STAIR_TOTAL_S);
      }
      quizEntity.s = target;
      placeStairsEntity(quizEntity);
    }
    quizEntity.banishTimer = 12;
    quizEntity.mesh.visible = false;
    for (const e of entities) {
      if (e !== quizEntity) e.stunTimer = Math.max(e.stunTimer, 5);
    }
    toast("You broke free! Run! 🏃");
  }
  graceTimer = 5;
  quizEntity = null;
  state = "playing";
  updateHud();
}

/* ============================== Win ============================== */
function winGame() {
  state = "won";
  audio.win();
  const stage = STAGES[currentStageId];
  const record = progress.stages[currentStageId];
  progress.wins += 1;
  record.wins += 1;
  if (!record.bestTime || elapsed < record.bestTime) {
    record.bestTime = Math.round(elapsed);
  }
  if (currentStageId === "level0") progress.bestTime = record.bestTime;
  saveProgress();
  $("win-title").textContent = stage.winTitle;
  $("win-subtitle").textContent = stage.winSub;
  $("next-btn").textContent = stage.nextLabel;
  $("win-stats").innerHTML =
    `${stage.name} time: <strong>${formatTime(elapsed)}</strong>` +
    (record.bestTime ? ` &nbsp;•&nbsp; Best: <strong>${formatTime(record.bestTime)}</strong>` : "") +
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
  } else if (e.type.id === "keis") {
    // Scuttle in bursts, then stop and tilt its key-head, listening.
    const cycle = e.phaseTimer % 2.6;
    moving = cycle < 1.7;
  } else if (e.type.id === "loks") {
    // Bigger and slower, longer listening pauses.
    const cycle = e.phaseTimer % 3.4;
    moving = cycle < 2.5;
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

/* ============================== Stairs loop ============================== */
// Place a stairs entity's mesh on the helix, facing its travel
// direction (toward the player along s).
function placeStairsEntity(e) {
  const p = helixPoint(e.s);
  e.pos.x = p.x;
  e.pos.z = p.z;
  e.mesh.position.set(p.x, p.y, p.z);
  const ahead = helixPoint(e.s + (player.s >= e.s ? 2 : -2));
  e.mesh.rotation.y = Math.atan2(ahead.x - p.x, ahead.z - p.z);
}

function syncPlayerStairs() {
  const p = helixPoint(player.s, player.rOff);
  player.x = p.x;
  player.y = p.y;
  player.z = p.z;
}

// Stage 3 frame update: movement is along the helix. W / joystick-up
// always climbs, S descends, A/D shift sideways within the steps.
// Returns the nearest Insanity distance along s for heart/danger/audio.
function updateStairs(dt, t) {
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
  const climb = -moveZ; // W / joystick-up = up the stairs
  // Turn the camera with the spiral as he climbs, keeping whatever
  // look offset he dragged to (looking back stays looking back).
  // Without this his view stays fixed in world space: a quarter
  // revolution in (~3s of walking) he faces the wall, half a
  // revolution in he faces back down the stairs, and following
  // the climb takes ~1,500px of look-drag per revolution.
  const lookOffset = player.yaw - helixYaw(player.s);
  if (Math.abs(climb) > 0.08 || Math.abs(moveX) > 0.08) {
    const running =
      keysDown.has("ShiftLeft") || keysDown.has("ShiftRight") ||
      Math.hypot(moveX, moveZ) > 0.92;
    const speed = (running ? 5.6 : 4.0) * Math.min(1, Math.abs(climb));
    player.s = THREE.MathUtils.clamp(player.s + climb * speed * dt, 0, STAIR_TOTAL_S);
    player.yaw = helixYaw(player.s) + lookOffset;
    player.rOff = THREE.MathUtils.clamp(
      player.rOff + moveX * 2.2 * dt, -STAIR.width / 2 + 0.45, STAIR.width / 2 - 0.45
    );
    stepAcc += Math.abs(climb) * speed * dt;
    if (stepAcc >= (running ? 2.7 : 2.1)) {
      stepAcc = 0;
      audio.footstep(running);
    }
  }
  syncPlayerStairs();

  // --- Tokens ---
  for (const key of keyObjects) {
    if (key.taken) continue;
    key.mesh.rotation.y = t * 2.2;
    key.mesh.position.y = key.baseY + Math.sin(t * 2.6 + key.s) * 0.14;
    if (Math.abs(player.s - key.s) < 1.35 && state === "playing") {
      openQuiz(null, key);
    }
  }

  // --- Exit: floor 94 at the top ---
  if (player.s > STAIR_TOTAL_S - 1.7 && state === "playing") {
    if (keysCollected >= 3) {
      winGame();
    } else if (toastTimer <= 0) {
      toast(STAGES[currentStageId].lockedToast(keysCollected));
    }
  }

  // --- Insanities: hunt along s, slower than the player, with pauses ---
  let nearest = Infinity;
  for (const e of entities) {
    if (e.banishTimer > 0) {
      e.banishTimer -= dt;
      if (e.banishTimer <= 0) e.mesh.visible = true; // reappears where banished to
      continue;
    }
    const dist = Math.abs(player.s - e.s);
    nearest = Math.min(nearest, dist);
    if (e.stunTimer > 0) {
      e.stunTimer -= dt;
      placeStairsEntity(e);
      animateEntity(e.type.id, e.mesh, t, false);
      continue;
    }
    e.phaseTimer += dt;
    const moving = e.phaseTimer % 4 < 3; // climb 3s, sway 1s
    if (moving && dist > 0.05 && state === "playing") {
      const dir = Math.sign(player.s - e.s);
      e.s = THREE.MathUtils.clamp(e.s + dir * e.type.speed * dt, 0, STAIR_TOTAL_S);
    }
    placeStairsEntity(e);
    animateEntity(e.type.id, e.mesh, t, moving);
    if (Math.abs(player.s - e.s) < 1.25 && graceTimer <= 0 && state === "playing") {
      openQuiz(e);
    }
  }

  // --- Compass toward next token, or floor 94 ---
  // Point along the stairs, not across the void: a token several
  // revolutions above can sit at any compass bearing in x/z, but
  // the way to it is always up (or down) the helix from here.
  let targetS = null;
  let label = STAGES[currentStageId].itemLabel;
  for (const key of keyObjects) {
    if (key.taken) continue;
    targetS = key.s;
    break; // tokens are in climbing order
  }
  if (targetS === null) {
    targetS = STAIR_TOTAL_S;
    label = STAGES[currentStageId].exitLabel;
  }
  const targetDir = Math.sign(targetS - player.s) || 1;
  const target = helixPoint(player.s + targetDir * 1.2, player.rOff);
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

  return nearest;
}

// Heart icon + danger vignette from the nearest hunter distance.
function updateHeartDanger(nearest, dt, t) {
  const closeness = nearest < 20 ? 1 - Math.max(0, nearest) / 20 : 0;
  const bpm = 55 + closeness * 105; // calm 55 -> panicked 160
  heartPhase += (dt * bpm) / 60;
  const pulse = Math.pow(Math.max(0, Math.sin(heartPhase * Math.PI * 2)), 3);
  const scale = 1 + closeness * 0.25 + pulse * (0.18 + closeness * 0.4);
  els.heart.style.transform = `scale(${scale.toFixed(3)})`;
  els.heart.style.opacity = String(0.35 + closeness * 0.65);
  els.danger.style.opacity = String(
    nearest < 13 ? Math.min(0.9, (1 - nearest / 13) * (0.75 + Math.sin(t * 6) * 0.25)) : 0
  );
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
      panel.mat.color.setHex(on ? panel.onColor : panel.offColor);
    }
  }

  // Random blackouts while playing (never in the bright stairwell).
  if (state === "playing" && currentStageId !== "stairs") {
    blackoutTimer -= dt;
    if (blackoutTimer <= 0) {
      blackoutLeft = 0.5 + Math.random() * 0.9;
      blackoutTimer = 16 + Math.random() * 20;
      audio.clank();
    }
  }
  if (blackoutLeft > 0) {
    blackoutLeft -= dt;
    els.blackout.style.opacity = "0.35";
    ambient.intensity = ambientBase * 0.55;
  } else {
    els.blackout.style.opacity = "0";
    ambient.intensity = ambientBase;
  }

  if (state === "playing") {
    elapsed += dt;
    graceTimer = Math.max(0, graceTimer - dt);
    if (toastTimer > 0) {
      toastTimer -= dt;
      if (toastTimer <= 0) els.toast.classList.add("hidden");
    }

    if (currentStageId === "stairs") {
      const nearest = updateStairs(dt, t);
      audio.update(dt, nearest);
      updateHeartDanger(nearest, dt, t);
      hudClock += dt;
      if (hudClock > 0.25) {
        hudClock = 0;
        els.timer.textContent = formatTime(elapsed);
      }
    } else {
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
      key.mesh.position.y = key.baseY + Math.sin(t * 2.6 + key.x) * 0.14;
      if (Math.hypot(player.x - key.x, player.z - key.z) < 1.35 && state === "playing") {
        // Touching a key / power cell opens a word quiz;
        // a correct answer collects it.
        openQuiz(null, key);
      }
    }

    // --- Exit ---
    const exitDist = Math.hypot(player.x - starts.exit.x, player.z - starts.exit.z);
    if (exitDist < 1.7) {
      if (keysCollected >= 3) {
        winGame();
      } else if (toastTimer <= 0) {
        toast(STAGES[currentStageId].lockedToast(keysCollected));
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
    updateHeartDanger(nearest, dt, t);

    // --- Compass toward nearest key, or the exit ---
    let target = null;
    let label = STAGES[currentStageId].itemLabel;
    for (const key of keyObjects) {
      if (key.taken) continue;
      const d = Math.hypot(key.x - player.x, key.z - player.z);
      if (!target || d < target.d) target = { x: key.x, z: key.z, d };
    }
    if (!target) {
      target = { x: starts.exit.x, z: starts.exit.z };
      label = STAGES[currentStageId].exitLabel;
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
    }
  } else {
    // Idle animation behind menus.
    for (const e of entities) {
      if (currentStageId === "stairs") placeStairsEntity(e);
      else e.mesh.position.set(e.pos.x, 0, e.pos.z);
      animateEntity(e.type.id, e.mesh, t, false);
    }
    for (const key of keyObjects) {
      if (!key.taken) key.mesh.rotation.y = t * 2.2;
    }
    els.danger.style.opacity = "0";
  }

  // Camera + flashlight follow the player (gentle head-bob while playing).
  const bob = state === "playing" ? Math.sin(t * 7) * 0.035 : 0;
  camera.position.set(player.x, player.y + 1.62 + bob, player.z);
  camera.rotation.order = "YXZ";
  camera.rotation.y = player.yaw;
  camera.rotation.x = player.pitch;
  flashlight.position.copy(camera.position);
  const lookDir = new THREE.Vector3();
  camera.getWorldDirection(lookDir);
  flashlight.target.position.copy(camera.position).add(lookDir.multiplyScalar(10));
  // Flashlight flickers faintly, worse during blackouts.
  flashlight.intensity = blackoutLeft > 0
    ? 45 + Math.random() * 15
    : flashBase + Math.sin(t * 31) * (flashBase * 0.04);

  renderer.render(scene, camera);
}
frame();

/* ============================== UI wiring ============================== */
function refreshProgressNote() {
  const parts = [];
  if (progress.mastered.length) parts.push(`Words learned: ${progress.mastered.length} / ${WORDS.length}`);
  if (progress.escapes) parts.push(`Escapes: ${progress.escapes}`);
  for (const id of ["level0", "odyssey", "stairs"]) {
    const record = progress.stages[id];
    if (record.bestTime) parts.push(`${STAGES[id].name} best: ${formatTime(record.bestTime)}`);
  }
  $("progress-note").textContent = parts.join("  •  ");
}

// Start on the stage he played last; fills in title/dossier/HUD.
applyStage(currentStageId);
refreshProgressNote();

document.querySelectorAll(".stage-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    audio.start();
    applyStage(btn.dataset.stage);
  });
});

function beginRun(toastText) {
  audio.start();
  resetRun();
  els.start.classList.add("hidden");
  els.win.classList.add("hidden");
  els.hud.classList.remove("hidden");
  els.touch.classList.remove("hidden");
  state = "playing";
  toast(toastText, 3.4);
}

$("start-btn").addEventListener("click", () => {
  beginRun(STAGES[currentStageId].startToast);
});

$("again-btn").addEventListener("click", () => {
  beginRun(STAGES[currentStageId].againToast);
});

$("next-btn").addEventListener("click", () => {
  applyStage(STAGES[currentStageId].nextStage);
  beginRun(STAGES[currentStageId].startToast);
});

$("menu-btn").addEventListener("click", () => {
  state = "menu";
  els.win.classList.add("hidden");
  els.hud.classList.add("hidden");
  els.touch.classList.add("hidden");
  refreshProgressNote();
  els.start.classList.remove("hidden");
});

// iOS Safari can leave the AudioContext suspended/interrupted; retry the
// unlock on every tap and when returning to the tab.
window.addEventListener("pointerdown", () => audio.unlock(), { passive: true });
window.addEventListener("touchend", () => audio.unlock(), { passive: true });
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) audio.unlock();
});

$("mute-btn").addEventListener("click", (e) => {
  audio.setMuted(!audio.muted);
  e.currentTarget.textContent = audio.muted ? "🔇" : "🔊";
});
