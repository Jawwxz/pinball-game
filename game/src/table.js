// Senja Pinball — the table's geometry: walls, bumpers, slingshots, rollovers,
// drop targets, spinner, ramp and the plunger lane. Everything is a plain
// segment or circle so the physics step stays simple and uniform.

import {
  BUMPERS,
  RAMP_POINTS,
  ROLLOVERS,
  SPINNER,
  TARGETS,
} from './config.js';

const rad = (deg) => (deg * Math.PI) / 180;

// Sample an arc into wall segments.
function arcSegments(cx, cy, r, a0, a1, stepDeg = 6) {
  const segs = [];
  let prev = { x: cx + r * Math.cos(rad(a0)), y: cy + r * Math.sin(rad(a0)) };
  for (let a = a0 + stepDeg; a <= a1; a += stepDeg) {
    const p = { x: cx + r * Math.cos(rad(a)), y: cy + r * Math.sin(rad(a)) };
    segs.push({ ax: prev.x, ay: prev.y, bx: p.x, by: p.y });
    prev = p;
  }
  const end = { x: cx + r * Math.cos(rad(a1)), y: cy + r * Math.sin(rad(a1)) };
  segs.push({ ax: prev.x, ay: prev.y, bx: end.x, by: end.y });
  return segs;
}

// A wall segment. `kick` is an extra outward speed given on impact (slingshots).
// `oneWay` blocks only balls moving along its blocking normal.
function wall(ax, ay, bx, by, opts = {}) {
  return { ax, ay, bx, by, kick: opts.kick ?? 0, oneWay: opts.oneWay ?? null };
}

// The ramp as a polyline with cumulative lengths, so a ball can ride it by
// arc-length and be released at the far end with the exit tangent.
function buildRamp(points) {
  const cum = [0];
  for (let i = 1; i < points.length; i++) {
    const dx = points[i].x - points[i - 1].x;
    const dy = points[i].y - points[i - 1].y;
    cum.push(cum[i - 1] + Math.hypot(dx, dy));
  }
  const total = cum[cum.length - 1];
  const pointAt = (s) => {
    const clamped = Math.max(0, Math.min(total, s));
    let i = 1;
    while (i < cum.length - 1 && cum[i] < clamped) i++;
    const segLen = cum[i] - cum[i - 1] || 1;
    const t = (clamped - cum[i - 1]) / segLen;
    return {
      x: points[i - 1].x + (points[i].x - points[i - 1].x) * t,
      y: points[i - 1].y + (points[i].y - points[i - 1].y) * t,
      tx: (points[i].x - points[i - 1].x) / segLen,
      ty: (points[i].y - points[i - 1].y) / segLen,
    };
  };
  return { points, cum, total, pointAt };
}

export function buildTable() {
  const walls = [];

  // Top arch: a half circle over the table, centre (370, 330), radius 330.
  walls.push(...arcSegments(370, 330, 330, 180, 360));

  // Outer walls.
  walls.push(wall(40, 330, 40, 740)); // left wall
  walls.push(wall(700, 330, 700, 745)); // right wall (plunger lane outer)

  // Plunger lane: divider from the field, and a one-way gate at its mouth so
  // a ball in play cannot fall back down the lane. The gate blocks rightward
  // motion (normal -x); a ball launched up the lane passes on its right.
  walls.push(wall(640, 380, 640, 700)); // lane divider
  walls.push(wall(640, 300, 640, 380, { oneWay: { nx: -1, ny: 0 } }));
  walls.push(wall(640, 745, 700, 745)); // plunger floor

  // Lower lanes: outlane dividers and the guides that feed the flippers.
  walls.push(wall(140, 560, 140, 680)); // left outlane divider
  walls.push(wall(140, 680, 255, 715)); // left inlane guide
  walls.push(wall(600, 560, 600, 680)); // right outlane divider
  walls.push(wall(600, 680, 485, 715)); // right inlane guide

  // Slingshots: triangular bodies above the flippers. The upper face kicks.
  const leftSling = {
    face: wall(165, 560, 250, 630, { kick: 420 }),
    edges: [wall(165, 560, 170, 680), wall(170, 680, 250, 630)],
    body: [
      { x: 165, y: 560 },
      { x: 250, y: 630 },
      { x: 170, y: 680 },
    ],
    flash: 0,
  };
  const rightSling = {
    face: wall(575, 560, 490, 630, { kick: 420 }),
    edges: [wall(575, 560, 570, 680), wall(570, 680, 490, 630)],
    body: [
      { x: 575, y: 560 },
      { x: 490, y: 630 },
      { x: 570, y: 680 },
    ],
    flash: 0,
  };
  walls.push(leftSling.face, ...leftSling.edges);
  walls.push(rightSling.face, ...rightSling.edges);

  return {
    walls,
    bumpers: BUMPERS.map((b) => ({ ...b, flash: 0 })),
    slings: [leftSling, rightSling],
    rollovers: ROLLOVERS.map((r) => ({ ...r, lit: false, flash: 0 })),
    inlanes: [
      { x: 195, y: 692, r: 13, lit: false, flash: 0 },
      { x: 545, y: 692, r: 13, lit: false, flash: 0 },
    ],
    targets: TARGETS.map((t) => ({ ...t, down: false, flash: 0 })),
    spinner: { ...SPINNER, angle: 0, spin: 0 },
    ramp: buildRamp(RAMP_POINTS),
  };
}
