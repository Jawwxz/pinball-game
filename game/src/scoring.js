// Senja Pinball — scoring: points, multiplier, ramp combos, the SENJA
// rollovers that start multiball, drop targets, and the end-of-ball bonus.

import { SCORE } from './config.js';

export class Scoring {
  constructor() {
    this.resetGame();
  }

  resetGame() {
    this.score = 0;
    this.multiplier = 1;
    this.rampCombo = 0;
    this.rampComboTimer = 0;
    this.locks = 0;
    this.targetsDown = 0;
    this.bonus = 0;
    this.skillArmed = false;
    this.skillTimer = 0;
    this.messages = []; // { text, t, ttl }
  }

  // Floating message shown in the middle of the table.
  shout(text, ttl = 1.6) {
    this.messages.push({ text, t: 0, ttl });
    if (this.messages.length > 4) this.messages.shift();
  }

  add(base, label) {
    const pts = base * this.multiplier;
    this.score += pts;
    if (label) this.shout(`${label} +${pts.toLocaleString('en-US')}`, 1.1);
    return pts;
  }

  bumper() {
    this.add(SCORE.bumper, 'Bumper');
  }

  sling() {
    this.add(SCORE.sling, 'Sling');
  }

  spinner() {
    this.add(SCORE.spinner, 'Spinner');
  }

  inlane() {
    this.add(SCORE.inlane, 'Inlane');
  }

  // A rollover lights its letter. Completing SENJA starts multiball.
  // Returns 'multiball' when a new ball should be added.
  rollover(letter) {
    this.add(SCORE.rollover, letter);
    if (this.skillArmed) {
      this.skillArmed = false;
      this.add(SCORE.skillShot, 'SKILL SHOT');
    }
    return null;
  }

  senjaComplete() {
    this.shout('SENJA! MULTIBALL', 2.2);
    return 'multiball';
  }

  // A drop target falls. All three down: set bonus, multiplier up, reset.
  targetDown() {
    this.targetsDown++;
    this.add(SCORE.target, 'Target');
    if (this.targetsDown >= 3) {
      this.targetsDown = 0;
      this.multiplier = Math.min(5, this.multiplier + 1);
      this.add(SCORE.targetSet, 'ALL TARGETS');
      this.shout(`Multiplier x${this.multiplier}`, 1.8);
      return 'resetTargets';
    }
    return null;
  }

  rampEnter() {
    const now = this.rampComboTimer > 0;
    this.rampCombo = now ? Math.min(5, this.rampCombo + 1) : 1;
    this.rampComboTimer = 10;
    const pts = SCORE.ramp * this.rampCombo;
    this.score += pts;
    this.shout(`RAMP x${this.rampCombo} +${pts.toLocaleString('en-US')}`, 1.4);
  }

  rampExit() {
    this.add(SCORE.rampExit, 'Ramp out');
  }

  armSkillShot() {
    this.skillArmed = true;
    this.skillTimer = 8;
  }

  // End-of-ball bonus: targets and ramps banked, times the multiplier.
  collectBonus() {
    const base = this.targetsDown * SCORE.target + this.rampCombo * 100;
    const pts = base * this.multiplier;
    this.score += pts;
    this.bonus = pts;
    this.rampCombo = 0;
    this.rampComboTimer = 0;
    return pts;
  }

  update(dt) {
    if (this.rampComboTimer > 0) {
      this.rampComboTimer -= dt;
      if (this.rampComboTimer <= 0) this.rampCombo = 0;
    }
    if (this.skillTimer > 0) {
      this.skillTimer -= dt;
      if (this.skillTimer <= 0) this.skillArmed = false;
    }
    for (const m of this.messages) m.t += dt;
    this.messages = this.messages.filter((m) => m.t < m.ttl);
  }
}
