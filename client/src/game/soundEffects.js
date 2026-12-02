// Lightweight Web Audio API arcade sound synthesizer (no external audio assets required)
class ArcadeSoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  _ensureCtx() {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== "undefined") {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMuted(muted) {
    this.muted = muted;
  }

  isMuted() {
    return this.muted;
  }

  _tone(freqStart, freqEnd, duration, type = "sine", gainPeak = 0.12, delay = 0) {
    const ctx = this._ensureCtx();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playCoin(combo = 0) {
    const pitchBoost = Math.min(combo, 12) * 28;
    this._tone(880 + pitchBoost, 1320 + pitchBoost, 0.11, "triangle", 0.11);
  }

  playLane() {
    this._tone(260, 390, 0.06, "sine", 0.06);
  }

  playJump() {
    this._tone(240, 640, 0.17, "triangle", 0.12);
  }

  playSlide() {
    this._tone(420, 140, 0.16, "sawtooth", 0.06);
  }

  playPowerup() {
    this._tone(523.25, 659.25, 0.12, "triangle", 0.12, 0);
    this._tone(659.25, 783.99, 0.12, "triangle", 0.12, 0.08);
    this._tone(783.99, 1046.5, 0.2, "triangle", 0.14, 0.16);
  }

  playUnlock() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this._tone(n, n * 1.02, 0.18, "sine", 0.1, idx * 0.07);
    });
  }

  playShieldBreak() {
    this._tone(480, 110, 0.25, "sawtooth", 0.13);
    this._tone(720, 220, 0.22, "square", 0.08, 0.05);
  }

  playCrash() {
    this._tone(180, 48, 0.35, "sawtooth", 0.18);
    this._tone(120, 40, 0.3, "square", 0.12, 0.04);
  }
}

export const arcadeSfx = new ArcadeSoundEngine();
