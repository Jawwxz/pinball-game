// Senja Pinball — table constants and tuning.
// All coordinates are canvas pixels. The table is the left ~660px; the right
// side is the scoreboard panel. y grows downward.

export const CANVAS_W = 1280;
export const CANVAS_H = 800;

// Table bounds (the playfield rectangle).
export const TABLE = { x: 40, y: 20, w: 660, h: 760 };

// Ball.
export const BALL_R = 9;
export const GRAVITY = 1500; // px / s^2
export const MAX_SPEED = 1600;

// Plunger lane (far right channel, x 640..700 in table space).
export const LANE = { x0: 640, x1: 700, top: 20, floorY: 745 };

// Flippers.
export const FLIPPER = {
  len: 80,
  leftPivot: { x: 255, y: 710 },
  rightPivot: { x: 485, y: 710 },
  restAngle: 28, // degrees below horizontal, pointing inward
  activeAngle: -28, // degrees above horizontal
  upSpeed: 26, // rad/s while the key is held
  downSpeed: 9, // rad/s falling back
};

// Pop bumpers.
export const BUMPERS = [
  { x: 280, y: 200, r: 26, color: '#ff9f1c' },
  { x: 460, y: 200, r: 26, color: '#2ec4b6' },
  { x: 370, y: 300, r: 26, color: '#e71d73' },
];

// Rollover lanes spelling SENJA.
export const ROLLOVERS = [
  { x: 220, y: 140, r: 12, letter: 'S' },
  { x: 370, y: 130, r: 12, letter: 'E' },
  { x: 520, y: 140, r: 12, letter: 'N' },
];

// Drop targets on the left wall.
export const TARGETS = [
  { x: 58, y: 375, w: 14, h: 26 },
  { x: 58, y: 425, w: 14, h: 26 },
  { x: 58, y: 475, w: 14, h: 26 },
];

// Spinner in the middle of the table.
export const SPINNER = { x: 370, y: 430, len: 44 };

// The left ramp: a raised curved track the ball can ride.
export const RAMP_POINTS = [
  { x: 130, y: 500 },
  { x: 110, y: 380 },
  { x: 130, y: 260 },
  { x: 200, y: 180 },
  { x: 300, y: 160 },
];
export const RAMP_MIN_ENTRY_SPEED = 250;

// Scoring.
export const SCORE = {
  bumper: 100,
  sling: 50,
  rollover: 150,
  target: 250,
  targetSet: 1000,
  spinner: 25,
  ramp: 500,
  rampExit: 250,
  skillShot: 1000,
  inlane: 100,
};

// Balls per game.
export const BALLS_PER_GAME = 3;

// Dusk palette for the table.
export const COLORS = {
  felt: '#1b1440',
  feltGlow: '#2a1d5e',
  rail: '#c9c2d6',
  railDark: '#6d6484',
  flipper: '#ff9f1c',
  ball: '#e8e6f0',
  sun: '#ff7b3d',
  panel: '#120d2b',
  panelLine: '#3d2f6b',
  text: '#f5f0ff',
  dim: '#9a8fc4',
  gold: '#ffd166',
};
