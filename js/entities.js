// The four Backrooms entities. Models are built from three.js
// primitives — no external model files. Scary silhouettes, no gore.
//
// Each entity type defines its name, a lore line shown on the catch
// card (English), its chase speed (always below the player's), and
// a builder that returns a THREE.Group. Movement behaviour lives in
// main.js; per-frame model animation is in animateEntity() below.

import * as THREE from "three";

const black = (roughness = 0.9) =>
  new THREE.MeshStandardMaterial({ color: 0x050505, roughness });
const glowWhite = () =>
  new THREE.MeshBasicMaterial({ color: 0xf5f2d8 });

function grin(radius, tube, material) {
  // A wide arc — the lower half of a torus reads as a grin.
  const geo = new THREE.TorusGeometry(radius, tube, 8, 24, Math.PI);
  const mesh = new THREE.Mesh(geo, material);
  mesh.rotation.z = Math.PI; // arc opening upward = smile curve
  return mesh;
}

function eyes(spacing, size, material) {
  const group = new THREE.Group();
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(size, 10, 10), material);
    eye.position.x = side * spacing;
    group.add(eye);
  }
  return group;
}

// --- Bacteria: a tall tangle of black wires that twitches. ---
function buildBacteria() {
  const group = new THREE.Group();
  const mat = black(0.6);
  const wires = new THREE.Group();
  for (let i = 0; i < 46; i++) {
    const length = 1.4 + Math.random() * 1.8;
    const wire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.03, length, 5),
      mat
    );
    const angle = Math.random() * Math.PI * 2;
    const lean = 0.15 + Math.random() * 0.55;
    wire.position.set(
      Math.cos(angle) * 0.22,
      length / 2 + Math.random() * 0.5,
      Math.sin(angle) * 0.22
    );
    wire.rotation.set(Math.sin(angle) * lean, 0, Math.cos(angle) * lean);
    wires.add(wire);
  }
  // Dense knot where a head should be.
  const knot = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34, 1), mat);
  knot.position.y = 2.35;
  knot.scale.y = 1.35;
  group.add(wires, knot);
  group.userData = { wires, knot };
  return group;
}

// --- Smiler: pitch black; only glowing eyes and grin show. ---
function buildSmiler() {
  const group = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 1.5, 6, 12), black(1));
  body.position.y = 1.35;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 16), black(1));
  head.position.y = 2.45;
  head.scale.set(0.9, 1.15, 0.9);
  const face = new THREE.Group();
  const eyePair = eyes(0.14, 0.045, glowWhite());
  eyePair.position.y = 0.1;
  const smile = grin(0.19, 0.028, glowWhite());
  smile.position.y = -0.02;
  face.add(eyePair, smile);
  face.position.set(0, 2.45, 0.3);
  group.add(body, head, face);
  group.userData = { face };
  return group;
}

// --- Hound: fast quadruped, hunts by smell, must stop to rest. ---
function buildHound() {
  const group = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: 0x2b2723, roughness: 0.95 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.95, 6, 12), skin);
  body.rotation.x = Math.PI / 2;
  body.position.y = 0.78;
  const head = new THREE.Group();
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.27, 14, 14), skin);
  skull.scale.set(0.85, 0.9, 1.25);
  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.45, 10), skin);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, -0.05, 0.38);
  const eyePair = eyes(0.11, 0.035, new THREE.MeshBasicMaterial({ color: 0xffd27a }));
  eyePair.position.set(0, 0.08, 0.2);
  head.add(skull, snout, eyePair);
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.3, 6), skin);
    ear.position.set(side * 0.14, 0.3, -0.05);
    ear.rotation.z = side * -0.25;
    head.add(ear);
  }
  head.position.set(0, 0.92, 0.78);
  const legs = [];
  for (const [x, z] of [[-0.2, 0.42], [0.2, 0.42], [-0.2, -0.45], [0.2, -0.45]]) {
    const leg = new THREE.Group();
    const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.04, 0.78, 8), skin);
    limb.position.y = -0.39;
    leg.add(limb);
    leg.position.set(x, 0.78, z);
    legs.push(leg);
    group.add(leg);
  }
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.015, 0.7, 6), skin);
  tail.position.set(0, 0.95, -0.85);
  tail.rotation.x = -0.9;
  group.add(body, head, tail);
  group.userData = { legs, head };
  return group;
}

// --- Partygoer: pale yellow, fixed grin, moves only unobserved. ---
function buildPartygoer() {
  const group = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: 0xd8c26a, roughness: 0.85 });
  const dark = new THREE.MeshBasicMaterial({ color: 0x141005 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 1.25, 6, 12), skin);
  body.position.y = 1.25;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.4, 18, 18), skin);
  head.position.y = 2.42;
  head.scale.set(0.92, 1.05, 0.92);
  const face = new THREE.Group();
  const eyePair = eyes(0.15, 0.05, dark);
  eyePair.position.y = 0.12;
  const smile = grin(0.22, 0.035, dark);
  smile.position.y = 0.02;
  face.add(eyePair, smile);
  face.position.set(0, 2.42, 0.33);
  const arms = [];
  for (const side of [-1, 1]) {
    const arm = new THREE.Group();
    const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.05, 1.35, 8), skin);
    limb.position.y = -0.67;
    arm.add(limb);
    arm.position.set(side * 0.44, 1.85, 0);
    arm.rotation.z = side * 0.12;
    arms.push(arm);
    group.add(arm);
  }
  group.add(body, head, face);
  group.userData = { arms, head };
  return group;
}

export const ENTITY_TYPES = [
  {
    id: "bacteria",
    name: "The Bacteria",
    lore: "A tall tangle of black wires. It twitches even when it stands still.",
    speed: 2.1,
    build: buildBacteria,
  },
  {
    id: "smiler",
    name: "The Smiler",
    lore: "In the dark you see only its eyes and its grin. Then it moves — in sudden steps.",
    speed: 2.6, // applied in bursts; average is slower
    build: buildSmiler,
  },
  {
    id: "hound",
    name: "The Hound",
    lore: "It hunts by smell and runs fast — but it must stop to rest. That is your chance.",
    speed: 3.4, // fastest, but rests often; still below player speed
    build: buildHound,
  },
  {
    id: "partygoer",
    name: "The Partygoer",
    lore: "It only moves when you look away. Keep your eyes on it… if you can.",
    speed: 2.9,
    build: buildPartygoer,
  },
];

// Small idle/movement animation per entity type. `t` is elapsed
// seconds, `moving` is whether it advanced this frame.
export function animateEntity(typeId, group, t, moving) {
  const u = group.userData;
  if (typeId === "bacteria") {
    // Constant nervous twitching.
    u.wires.rotation.y = Math.sin(t * 7.3) * 0.05 + (Math.random() - 0.5) * 0.03;
    u.wires.position.x = (Math.random() - 0.5) * 0.03;
    u.knot.rotation.y = t * 0.7;
    u.knot.position.y = 2.35 + Math.sin(t * 3.1) * 0.05;
  } else if (typeId === "smiler") {
    u.face.position.y = 2.45 + Math.sin(t * 1.7) * 0.03;
    group.rotation.z = Math.sin(t * 0.9) * 0.02;
  } else if (typeId === "hound") {
    const swing = moving ? Math.sin(t * 11) * 0.55 : 0;
    u.legs[0].rotation.x = swing;
    u.legs[3].rotation.x = swing;
    u.legs[1].rotation.x = -swing;
    u.legs[2].rotation.x = -swing;
    u.head.position.y = 0.92 + (moving ? Math.abs(Math.sin(t * 11)) * 0.05 : Math.sin(t * 2.2) * 0.02);
  } else if (typeId === "partygoer") {
    const sway = moving ? Math.sin(t * 5.2) * 0.35 : Math.sin(t * 1.3) * 0.04;
    u.arms[0].rotation.x = sway;
    u.arms[1].rotation.x = -sway;
    u.head.rotation.z = Math.sin(t * 0.8) * 0.06;
  }
}
