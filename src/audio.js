/**
 * BRUMINA: TauSpread — Procedural Web Audio Synthesizer
 * Zero external audio assets; unlocks cleanly on first user gesture (iOS/Android safe).
 */

export class SoundEngine {
  constructor() {
    /** @type {AudioContext | null} */
    this.ctx = null;
    this.muted = false;
    this.ambientRunning = false;
    /** @type {GainNode | null} */
    this.ambientGain = null;
    /** @type {OscillatorNode[]} */
    this.ambientOscs = [];
  }

  unlock() {
    if (this.muted) return;
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || /** @type {any} */ (window).webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    } catch {
      // Ignore audio errors on restricted devices
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.ambientGain && this.ctx) {
      this.ambientGain.gain.setTargetAtTime(muted ? 0 : 0.032, this.ctx.currentTime, 0.15);
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    if (!this.muted) this.unlock();
    return this.muted;
  }

  /** Start a subtle warm cosmic ambient pad during active play */
  startAmbient() {
    this.unlock();
    if (!this.ctx || this.ambientRunning) return;
    try {
      const now = this.ctx.currentTime;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(this.muted ? 0.0001 : 0.032, now + 1.2);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      // Dreamy D-minor / F-major9 pad freqs
      const freqs = [146.83, 220.0, 261.63];
      this.ambientOscs = freqs.map((f, i) => {
        const osc = this.ctx.createOscillator();
        osc.type = i === 0 ? 'sine' : 'triangle';
        osc.frequency.value = f;
        osc.detune.value = (i - 1) * 6;
        osc.connect(filter);
        osc.start();
        return osc;
      });
      this.ambientGain = gain;
      this.ambientRunning = true;
    } catch {
      // Ignore
    }
  }

  stopAmbient() {
    if (!this.ctx || !this.ambientRunning) return;
    try {
      const now = this.ctx.currentTime;
      if (this.ambientGain) {
        this.ambientGain.gain.setTargetAtTime(0.0001, now, 0.2);
      }
      const oscs = this.ambientOscs;
      setTimeout(() => {
        oscs.forEach((o) => {
          try { o.stop(); } catch {}
        });
      }, 450);
    } catch {}
    this.ambientOscs = [];
    this.ambientRunning = false;
  }

  /** @param {number} freq @param {number} dur @param {OscillatorType} type @param {number} vol @param {number} [endFreq] */
  _tone(freq, dur, type = 'sine', vol = 0.12, endFreq = freq) {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch {}
  }

  /** Musical pentatonic chime rising with combo */
  playOrb(combo = 1) {
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    const f = scale[Math.min(scale.length - 1, Math.max(0, combo - 1))];
    this._tone(f, 0.22, 'sine', 0.13, f * 1.03);
    setTimeout(() => this._tone(f * 1.5, 0.18, 'triangle', 0.07), 45);
  }

  playDash() {
    this._tone(240, 0.24, 'sawtooth', 0.08, 680);
    this._tone(160, 0.20, 'sine', 0.10, 420);
  }

  playPulse() {
    this._tone(130, 0.42, 'sine', 0.20, 42);
    this._tone(440, 0.30, 'triangle', 0.11, 880);
    setTimeout(() => this._tone(660, 0.26, 'sine', 0.09, 1120), 60);
  }

  playSwarm() {
    this._tone(420, 0.14, 'triangle', 0.09, 640);
    setTimeout(() => this._tone(560, 0.14, 'triangle', 0.09, 820), 70);
    setTimeout(() => this._tone(720, 0.18, 'sine', 0.09, 980), 140);
  }

  playFirewall() {
    this._tone(290, 0.25, 'square', 0.06, 195);
    this._tone(580, 0.22, 'sine', 0.08, 440);
  }

  playSleepWave() {
    this._tone(329.63, 0.65, 'sine', 0.11, 246.94);
    setTimeout(() => this._tone(493.88, 0.60, 'sine', 0.08, 392.0), 110);
  }

  playAlert() {
    this._tone(360, 0.14, 'triangle', 0.10, 290);
    setTimeout(() => this._tone(310, 0.18, 'triangle', 0.10, 240), 150);
  }

  playSmash(combo = 1) {
    const pitch = Math.min(1.6, 1 + combo * 0.08);
    this._tone(180 * pitch, 0.14, 'sawtooth', 0.12, 520 * pitch);
    this._tone(740 * pitch, 0.20, 'triangle', 0.12, 1180 * pitch);
  }

  playOverdrive() {
    const chord = [440, 554.37, 659.25, 880, 1108.73];
    chord.forEach((f, i) => {
      setTimeout(() => this._tone(f, 0.35, 'triangle', 0.11, f * 1.04), i * 55);
    });
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      setTimeout(() => this._tone(n, 0.36, 'triangle', 0.12), i * 95);
    });
  }

  playDefeat() {
    const notes = [349.23, 311.13, 261.63];
    notes.forEach((n, i) => {
      setTimeout(() => this._tone(n, 0.38, 'sine', 0.11), i * 140);
    });
  }
}
