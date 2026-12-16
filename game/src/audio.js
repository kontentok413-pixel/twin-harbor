/**
 * Procedural WebAudio synthesizer for Twin Harbor.
 * Produces chimes, mistake thuds, hint pings, completion fanfares, and a soft ambient pad.
 */
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.ambientGain = null;
    this.ambientStarted = false;
  }

  unlock() {
    if (this.muted) return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.ambientStarted) {
      this.startAmbientPad();
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.ambientGain && this.ctx) {
      this.ambientGain.gain.setTargetAtTime(this.muted ? 0 : 0.028, this.ctx.currentTime, 0.08);
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    if (!this.muted) this.unlock();
    return this.muted;
  }

  startAmbientPad() {
    if (!this.ctx || this.ambientStarted) return;
    this.ambientStarted = true;
    const now = this.ctx.currentTime;
    const master = this.ctx.createGain();
    master.gain.setValueAtTime(this.muted ? 0 : 0.028, now);
    master.connect(this.ctx.destination);
    this.ambientGain = master;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, now);
    filter.connect(master);

    for (const freq of [130.81, 196.0, 261.63]) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.connect(filter);
      osc.start(now);
    }
  }

  playTone(freq, duration, type = 'sine', volume = 0.14, delay = 0) {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;

    const start = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.03);
  }

  playFind(streak = 1) {
    const base = 523.25 * Math.pow(1.06, Math.min(streak - 1, 5));
    this.playTone(base, 0.22, 'triangle', 0.14, 0);
    this.playTone(base * 1.25, 0.28, 'sine', 0.15, 0.065);
  }

  playMistake() {
    this.playTone(175, 0.14, 'sawtooth', 0.08, 0);
    this.playTone(138, 0.18, 'triangle', 0.09, 0.07);
  }

  playHint() {
    this.playTone(659.25, 0.18, 'sine', 0.11, 0);
    this.playTone(880, 0.3, 'sine', 0.1, 0.09);
  }

  playComplete() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.34, 'triangle', 0.13, idx * 0.09);
    });
  }
}
