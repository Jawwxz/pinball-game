// Senja Pinball — the game loop: states, physics orchestration, triggers,
// multiball, and the screenshot hook (window.__senja) the maker uses to set
// up real renders of the game's own code.

import { BALLS_PER_GAME, BALL_R, LANE } from './config.js';
import { buildTable } from './table.js';
import { Flipper } from './flippers.js';
import { launchBall, makeBall, parkOnPlunger, tryEnterRamp, inPlungerLane } from './ball.js';
import { collideSegment, stepBall, stepRampBall } from './physics.js';
import { Scoring } from './scoring.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { draw } from './render.js';

const HIGH_KEY = 'senja-pinball-high';

class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.table = buildTable();
    this.leftFlipper = new Flipper('left');
    this.rightFlipper = new Flipper('right');
    this.scoring = new Scoring();
    this.sound = new SoundBank();
    this.input = new Input(canvas);
    this.input.onAnyKey = () => this.sound.ensure();
    this.phase = 'attract';
    this.balls = [];
    this.ballsLeft = BALLS_PER_GAME;
    this.highScore = Number(localStorage.getItem(HIGH_KEY) ?? 0) || 0;
    this.plungerCharge = 0;
    this.time = 0;
    this.muted = false;
    this._last = 0;
    this._spinCooldown = 0;
    this._inlaneCooldown = [0, 0];
  }

  startGame() {
    this.scoring.resetGame();
    this.table = buildTable();
    this.ballsLeft = BALLS_PER_GAME;
    this.balls = [];
    this.spawnParkedBall();
    this.phase = 'ready';
  }

  spawnParkedBall() {
    const ball = makeBall(0, 0);
    parkOnPlunger(ball);
    this.balls = [ball];
  }

  spawnMultiball() {
    const spots = [
      { x: 370, y: 80, vx: -40, vy: 30 },
      { x: 410, y: 60, vx: 50, vy: 40 },
    ];
    for (const s of spots) {
      if (this.balls.length >= 3) break;
      const ball = makeBall(s.x, s.y);
      ball.vx = s.vx;
      ball.vy = s.vy;
      this.balls.push(ball);
    }
    this.sound.multiball();
  }

  launch() {
    const ball = this.balls[0];
    if (!ball || !ball.parked) return;
    const charge = this.plungerCharge;
    launchBall(ball, charge);
    this.plungerCharge = 0;
    this.phase = 'playing';
    this.scoring.armSkillShot();
    this.sound.launch();
  }

  endBall() {
    const bonus = this.scoring.collectBonus();
    if (bonus > 0) this.scoring.shout(`BONUS +${bonus.toLocaleString('en-US')}`, 1.8);
    this.table.rollovers.forEach((r) => (r.lit = false));
    this.table.inlanes.forEach((l) => (l.lit = false));
    if (this.ballsLeft > 1) {
      this.ballsLeft--;
      this.spawnParkedBall();
      this.phase = 'ready';
    } else {
      this.phase = 'gameover';
      this.sound.gameOver();
      if (this.scoring.score > this.highScore) {
        this.highScore = this.scoring.score;
        localStorage.setItem(HIGH_KEY, String(this.highScore));
      }
    }
  }

  // ---- triggers, checked per substep for each free ball ----

  checkTriggers(ball) {
    const t = this.table;
    // Rollovers (SENJA).
    for (const r of t.rollovers) {
      if (!r.lit && Math.hypot(ball.x - r.x, ball.y - r.y) < r.r + 6) {
        r.lit = true;
        r.flash = 1;
        this.scoring.rollover(r.letter);
        this.sound.rollover();
        if (t.rollovers.every((x) => x.lit)) {
          this.scoring.senjaComplete();
          this.spawnMultiball();
          t.rollovers.forEach((x) => (x.lit = false));
        }
      }
    }
    // Inlane lights.
    t.inlanes.forEach((lane, i) => {
      if (this._inlaneCooldown[i] > 0) return;
      if (!lane.lit && Math.hypot(ball.x - lane.x, ball.y - lane.y) < lane.r + 6) {
        lane.lit = true;
        lane.flash = 1;
        this._inlaneCooldown[i] = 0.8;
        this.scoring.inlane();
        this.sound.rollover();
      }
    });
    // Drop targets: a vertical face on the left wall.
    for (const target of t.targets) {
      if (target.down) continue;
      const seg = { ax: target.x + target.w, ay: target.y, bx: target.x + target.w, by: target.y + target.h };
      if (collideSegment(ball, seg, 0.5)) {
        target.down = true;
        target.flash = 1;
        this.sound.target();
        const result = this.scoring.targetDown();
        if (result === 'resetTargets') {
          t.targets.forEach((x) => (x.down = false));
        }
      }
    }
    // Spinner: a ball crossing the bar scores and spins it.
    const s = t.spinner;
    if (this._spinCooldown <= 0 && Math.abs(ball.x - s.x) < 13 && Math.abs(ball.y - s.y) < s.len / 2 && Math.abs(ball.vx) > 80) {
      this._spinCooldown = 0.12;
      s.spin = ball.vx > 0 ? 14 : -14;
      this.scoring.spinner();
      this.sound.spinner();
    }
    // Ramp mouth.
    if (tryEnterRamp(ball, t.ramp)) {
      this.scoring.rampEnter();
      this.sound.ramp();
    }
  }

  // ---- one fixed substep ----

  step(dt) {
    this.time += dt;
    this.scoring.update(dt);
    this._spinCooldown = Math.max(0, this._spinCooldown - dt);
    this._inlaneCooldown = this._inlaneCooldown.map((c) => Math.max(0, c - dt));
    for (const b of this.table.bumpers) b.flash = Math.max(0, b.flash - dt * 3);
    for (const s of this.table.slings) s.flash = Math.max(0, s.flash - dt * 3);
    for (const r of this.table.rollovers) r.flash = Math.max(0, r.flash - dt * 3);
    for (const l of this.table.inlanes) l.flash = Math.max(0, l.flash - dt * 3);
    for (const tg of this.table.targets) tg.flash = Math.max(0, tg.flash - dt * 3);
    const sp = this.table.spinner;
    sp.angle += sp.spin * dt;
    sp.spin *= 1 - 2.5 * dt;

    if (this.phase !== 'playing') return;

    // Flippers.
    const prevLeft = this.leftFlipper.pressed;
    const prevRight = this.rightFlipper.pressed;
    this.leftFlipper.pressed = this.input.left;
    this.rightFlipper.pressed = this.input.right;
    this.leftFlipper.update(dt);
    this.rightFlipper.update(dt);
    if (this.leftFlipper.pressed && !prevLeft) this.sound.flipper();
    if (this.rightFlipper.pressed && !prevRight) this.sound.flipper();

    // Balls.
    for (const ball of [...this.balls]) {
      if (ball.parked) continue;
      if (ball.onRamp) {
        stepRampBall(ball, dt, this.table.ramp, () => this.scoring.rampExit());
        continue;
      }
      stepBall(ball, dt, this.table, (kind) => {
        if (kind === 'bumper') {
          this.scoring.bumper();
          this.sound.bumper();
        } else if (kind === 'sling') {
          this.scoring.sling();
          this.sound.sling();
          for (const s of this.table.slings) s.flash = 1;
        }
      });
      this.leftFlipper.collide(ball);
      this.rightFlipper.collide(ball);
      this.checkTriggers(ball);

      // A slow ball that fell back into the shooter lane parks on the plunger.
      if (inPlungerLane(ball) && Math.hypot(ball.vx, ball.vy) < 40 && ball.y > 600) {
        parkOnPlunger(ball);
        this.phase = 'ready';
        continue;
      }
      // Drain.
      if (ball.y > 775) {
        this.balls = this.balls.filter((b) => b !== ball);
        this.sound.drain();
        if (this.balls.length === 0) this.endBall();
      }
    }
  }

  // ---- per-frame input and phase handling ----

  frame(now) {
    const dt = Math.min(0.033, (now - this._last) / 1000 || 0.016);
    this._last = now;
    this.input.update(dt);

    if (this.input.consumeMute()) this.muted = !this.muted;
    this.sound.muted = this.muted;
    if (this.input.consumePause() && (this.phase === 'playing' || this.phase === 'paused')) {
      this.phase = this.phase === 'playing' ? 'paused' : 'playing';
    }
    if (this.input.consumeRestart() && this.phase !== 'attract') this.startGame();

    if (this.phase === 'attract') {
      if (this.input.anyKeyDown()) this.startGame();
    } else if (this.phase === 'ready') {
      this.plungerCharge = this.input.plungerHeld ? this.input.charge : this.plungerCharge;
      const released = this.input.consumePlungerRelease();
      if (released !== null) this.launch();
    } else if (this.phase === 'gameover') {
      if (this.input.anyKeyDown()) this.startGame();
    }

    if (this.phase !== 'paused') {
      const sub = 1 / 120;
      let acc = dt;
      let n = 0;
      while (acc > 0 && n < 4) {
        const h = Math.min(sub, acc);
        this.step(h);
        acc -= h;
        n++;
      }
    }
    draw(this.ctx, this);
    requestAnimationFrame((t) => this.frame(t));
  }

  run() {
    requestAnimationFrame((t) => {
      this._last = t;
      this.frame(t);
    });
  }
}

const canvas = document.getElementById('game');
const game = new Game(canvas);
game.run();

// Screenshot / test hook: lets the maker set up real renders of the game.
window.__senja = {
  game,
  setBall(x, y, vx = 0, vy = 0) {
    game.phase = 'playing';
    if (!game.balls.length) game.balls = [makeBall(x, y)];
    const b = game.balls[0];
    b.parked = false;
    b.onRamp = false;
    b.x = x;
    b.y = y;
    b.vx = vx;
    b.vy = vy;
  },
  startMultiball() {
    game.phase = 'playing';
    game.spawnMultiball();
  },
  setPhase(p) {
    game.phase = p;
  },
  launch(charge = 0.9) {
    game.phase = 'ready';
    if (!game.balls.length) game.spawnParkedBall();
    game.plungerCharge = charge;
    game.launch();
  },
  setScore(n) {
    game.scoring.score = n;
  },
  gameOver() {
    game.phase = 'gameover';
  },
  attract() {
    game.phase = 'attract';
  },
};
window.__senjaReady = true;
