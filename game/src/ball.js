// Senja Pinball — the balls. One ball is in play at a time until multiball
// adds more; every ball is either free (physics), riding the ramp, or parked
// on the plunger waiting to be launched.

import { BALL_R, LANE, RAMP_MIN_ENTRY_SPEED } from './config.js';

export function makeBall(x, y) {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    r: BALL_R,
    onRamp: false,
    rampS: 0,
    rampSpeed: 0,
    parked: false,
  };
}

export function parkOnPlunger(ball) {
  ball.x = (LANE.x0 + LANE.x1) / 2;
  ball.y = LANE.floorY - BALL_R - 2;
  ball.vx = 0;
  ball.vy = 0;
  ball.onRamp = false;
  ball.parked = true;
}

// Launch a parked ball up the lane with a charge from 0..1.
export function launchBall(ball, charge) {
  ball.parked = false;
  ball.vy = -(650 + charge * 950);
  ball.vx = 0;
}

// Try to catch a free ball at the ramp mouth. Returns true if it entered.
export function tryEnterRamp(ball, ramp) {
  if (ball.onRamp || ball.parked) return false;
  const entry = ramp.points[0];
  const d = Math.hypot(ball.x - entry.x, ball.y - entry.y);
  if (d > 26) return false;
  const next = ramp.pointAt(1);
  const tangent = { x: next.tx, y: next.ty };
  const along = ball.vx * tangent.x + ball.vy * tangent.y;
  if (along < RAMP_MIN_ENTRY_SPEED) return false;
  ball.onRamp = true;
  ball.rampS = 0;
  ball.rampSpeed = along;
  ball.x = entry.x;
  ball.y = entry.y;
  return true;
}

// The lane a ball sits in: 'plunger' when it is inside the shooter lane.
export function inPlungerLane(ball) {
  return ball.x > LANE.x0 + 4 && ball.y > 380;
}
