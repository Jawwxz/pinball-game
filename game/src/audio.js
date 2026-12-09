// Senja Pinball — synthesized sounds. Everything is an oscillator through a
// gain envelope; no audio files, so the game stays offline and self-contained.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  // Created on the first user gesture (browsers block audio before that).
  ensure() {
    if (!this.ctx) {
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  tone(freq, dur, type = 'sine', vol = 0.12, slideTo = null, delay = 0) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  flipper() {
    this.tone(180, 0.06, 'square', 0.08, 90);
  }

  bumper() {
    this.tone(520, 0.09, 'square', 0.1, 180);
    this.tone(1040, 0.06, 'sine', 0.06, 520);
  }

  sling() {
    this.tone(300, 0.07, 'triangle', 0.1, 140);
  }

  target() {
    this.tone(660, 0.08, 'square', 0.09, 440);
  }

  rollover() {
    this.tone(880, 0.1, 'sine', 0.09, 1320);
  }

  ramp() {
    this.tone(300, 0.35, 'sine', 0.1, 1200);
  }

  spinner() {
    this.tone(1200, 0.05, 'sine', 0.06, 900);
  }

  launch() {
    this.tone(220, 0.3, 'sawtooth', 0.07, 880);
  }

  drain() {
    this.tone(220, 0.5, 'sawtooth', 0.1, 55);
  }

  multiball() {
    [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.16, 'square', 0.09, null, i * 0.09));
  }

  gameOver() {
    [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.25, 'triangle', 0.1, null, i * 0.16));
  }
}
