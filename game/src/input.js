// Senja Pinball — keyboard and mouse input. Flippers on Z / left and slash /
// right (or a click on that half of the table), plunger on Space (hold to
// charge, release to launch) or by holding the mouse in the shooter lane.

import { LANE } from './config.js';

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.left = false;
    this.right = false;
    this.plungerHeld = false;
    this.plungerReleased = false; // edge: consumed by the game
    this.charge = 0;
    this.onAnyKey = null; // called on first interaction (audio unlock)
    this._keys = new Set();
    this._mouseLeft = false;
    this._mouseRight = false;
    this._mousePlunger = false;

    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      this._keys.add(e.code);
      this._poke();
      if (e.code === 'Space') e.preventDefault();
      if (e.code === 'KeyP') this._togglePause = true;
      if (e.code === 'KeyR') this._restart = true;
      if (e.code === 'KeyM') this._mute = true;
    });
    window.addEventListener('keyup', (e) => {
      this._keys.delete(e.code);
      if (e.code === 'Space') this.plungerReleased = true;
    });
    canvas.addEventListener('mousedown', (e) => {
      this._poke();
      const r = canvas.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * canvas.width;
      if (x > LANE.x0 + 40 && x < 700 + 40) {
        this._mousePlunger = true;
      } else if (x < 640) {
        this._mouseLeft = true;
      } else {
        this._mouseRight = true;
      }
    });
    window.addEventListener('mouseup', (e) => {
      if (this._mousePlunger) this.plungerReleased = true;
      this._mouseLeft = false;
      this._mouseRight = false;
      this._mousePlunger = false;
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  _poke() {
    if (this.onAnyKey) this.onAnyKey();
  }

  // Call once per frame; charge grows while the plunger is held.
  update(dt) {
    this.left = this._keys.has('KeyZ') || this._keys.has('ArrowLeft') || this._mouseLeft;
    this.right =
      this._keys.has('Slash') || this._keys.has('ArrowRight') || this._mouseRight;
    const held = this._keys.has('Space') || this._mousePlunger;
    this.plungerHeld = held;
    if (held) this.charge = Math.min(1, this.charge + dt / 1.1);
    else if (!this.plungerReleased) this.charge = 0;
  }

  consumePlungerRelease() {
    const r = this.plungerReleased;
    this.plungerReleased = false;
    const charge = this.charge;
    this.charge = 0;
    return r ? charge : null;
  }

  consumePause() {
    const p = this._togglePause;
    this._togglePause = false;
    return p;
  }

  consumeRestart() {
    const r = this._restart;
    this._restart = false;
    return r;
  }

  consumeMute() {
    const m = this._mute;
    this._mute = false;
    return m;
  }

  anyKeyDown() {
    return this._keys.size > 0 || this._mouseLeft || this._mouseRight;
  }
}
