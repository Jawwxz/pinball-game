// Senja Pinball — circle physics against segments and circles, with
// substepping so a fast ball never tunnels through a wall.

import { BALL_R, GRAVITY, MAX_SPEED } from './config.js';

// Closest point on segment AB to point P.
function closestOnSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((px - ax) * dx + (py - ay) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return { x: ax + dx * t, y: ay + dy * t, t };
}

// Resolve a ball against a fixed segment. `surfVx/surfVy` is the surface
// velocity at the contact point (for moving flippers). Returns true on hit.
export function collideSegment(ball, seg, restitution = 0.35, surfVx = 0, surfVy = 0) {
  // One-way gate: only blocks a ball moving along the blocking normal.
  if (seg.oneWay) {
    const vDot = ball.vx * seg.oneWay.nx + ball.vy * seg.oneWay.ny;
    if (vDot <= 0) return false;
  }
  const c = closestOnSegment(ball.x, ball.y, seg.ax, seg.ay, seg.bx, seg.by);
  let nx = ball.x - c.x;
  let ny = ball.y - c.y;
  const d = Math.hypot(nx, ny);
  if (d >= BALL_R || d === 0) return false;
  nx /= d;
  ny /= d;
  // Push the ball out of the wall.
  ball.x += nx * (BALL_R - d);
  ball.y += ny * (BALL_R - d);
  // Reflect the velocity relative to the surface, then add the surface back.
  const rvx = ball.vx - surfVx;
  const rvy = ball.vy - surfVy;
  const vn = rvx * nx + rvy * ny;
  if (vn < 0) {
    const j = -(1 + restitution) * vn;
    ball.vx += j * nx;
    ball.vy += j * ny;
  }
  // A slingshot face adds an extra kick along its outward normal.
  if (seg.kick) {
    ball.vx += nx * seg.kick;
    ball.vy += ny * seg.kick;
  }
  return true;
}

// Resolve a ball against a fixed circle (a bumper). `kick` is extra outward
// speed on impact. Returns true on hit.
export function collideCircle(ball, cx, cy, r, restitution = 0.4, kick = 0) {
  let nx = ball.x - cx;
  let ny = ball.y - cy;
  const d = Math.hypot(nx, ny);
  const minD = r + BALL_R;
  if (d >= minD || d === 0) return false;
  nx /= d;
  ny /= d;
  ball.x += nx * (minD - d);
  ball.y += ny * (minD - d);
  const vn = ball.vx * nx + ball.vy * ny;
  if (vn < 0) {
    const j = -(1 + restitution) * vn;
    ball.vx += j * nx;
    ball.vy += j * ny;
  }
  if (kick) {
    ball.vx += nx * kick;
    ball.vy += ny * kick;
  }
  return true;
}

// One physics step for a free (non-ramp) ball: gravity, then every wall,
// bumper and slingshot. `onHit` is called with (kind, data) for scoring.
export function stepBall(ball, dt, table, onHit) {
  ball.vy += GRAVITY * dt;
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > MAX_SPEED) {
    ball.vx = (ball.vx / speed) * MAX_SPEED;
    ball.vy = (ball.vy / speed) * MAX_SPEED;
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;

  for (const seg of table.walls) {
    if (collideSegment(ball, seg, 0.35)) {
      if (seg.kick) onHit('sling', seg);
    }
  }
  for (const b of table.bumpers) {
    if (collideCircle(ball, b.x, b.y, b.r, 0.4, 520)) {
      b.flash = 1;
      onHit('bumper', b);
    }
  }
}

// A ball riding the ramp follows its path by arc-length; gravity does not
// apply up there. Returns true while the ball stays on the ramp.
export function stepRampBall(ball, dt, ramp, onExit) {
  ball.rampS += ball.rampSpeed * dt;
  ball.rampSpeed *= 1 - 0.12 * dt; // gentle friction along the track
  if (ball.rampS >= ramp.total) {
    const end = ramp.pointAt(ramp.total);
    ball.onRamp = false;
    ball.x = end.x;
    ball.y = end.y;
    const v = Math.max(320, ball.rampSpeed);
    ball.vx = end.tx * v;
    ball.vy = end.ty * v;
    onExit(ball);
    return false;
  }
  const p = ramp.pointAt(ball.rampS);
  ball.x = p.x;
  ball.y = p.y;
  return true;
}
