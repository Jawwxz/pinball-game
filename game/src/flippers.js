// Senja Pinball — the two flippers. Each is a rotating segment around a pivot:
// at rest it points down-inward, pressed it snaps up. The ball feels the
// flipper's surface velocity at the contact point, which is what makes a
// well-timed flip actually launch the ball.

import { FLIPPER } from './config.js';
import { collideSegment } from './physics.js';

const rad = (deg) => (deg * Math.PI) / 180;

export class Flipper {
  constructor(side) {
    this.side = side; // 'left' | 'right'
    const pivot = side === 'left' ? FLIPPER.leftPivot : FLIPPER.rightPivot;
    this.px = pivot.x;
    this.py = pivot.y;
    this.len = FLIPPER.len;
    // Left: rest +28 deg (down-right), active -28 deg (up-right).
    // Right: mirrored, rest 152 deg, active 208 deg.
    this.rest = side === 'left' ? rad(FLIPPER.restAngle) : rad(180 - FLIPPER.restAngle);
    this.active = side === 'left' ? rad(-FLIPPER.activeAngle) : rad(180 + FLIPPER.activeAngle);
    this.angle = this.rest;
    this.angVel = 0;
    this.pressed = false;
  }

  tip() {
    return {
      x: this.px + Math.cos(this.angle) * this.len,
      y: this.py + Math.sin(this.angle) * this.len,
    };
  }

  segment() {
    const t = this.tip();
    return { ax: this.px, ay: this.py, bx: t.x, by: t.y };
  }

  update(dt) {
    const target = this.pressed ? this.active : this.rest;
    const speed = this.pressed ? FLIPPER.upSpeed : FLIPPER.downSpeed;
    const prev = this.angle;
    const diff = target - this.angle;
    const step = Math.sign(diff) * Math.min(Math.abs(diff), speed * dt);
    this.angle += step;
    this.angVel = (this.angle - prev) / Math.max(dt, 1e-6);
  }

  // Surface velocity at a contact point on the flipper: omega x r.
  surfaceVelocityAt(x, y) {
    const rx = x - this.px;
    const ry = y - this.py;
    return { vx: -this.angVel * ry, vy: this.angVel * rx };
  }

  // Collide a ball with this flipper. Returns true on hit.
  collide(ball) {
    const seg = this.segment();
    // Closest point on the flipper to the ball, for the surface velocity.
    const dx = seg.bx - seg.ax;
    const dy = seg.by - seg.ay;
    const len2 = dx * dx + dy * dy || 1;
    let t = ((ball.x - seg.ax) * dx + (ball.y - seg.ay) * dy) / len2;
    t = Math.max(0, Math.min(1, t));
    const cx = seg.ax + dx * t;
    const cy = seg.ay + dy * t;
    const sv = this.surfaceVelocityAt(cx, cy);
    return collideSegment(ball, seg, 0.25, sv.vx, sv.vy);
  }
}
