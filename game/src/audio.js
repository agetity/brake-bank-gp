// Brake-Bank GP — tiny WebAudio bleeps, created lazily on first user gesture
// so nothing autoplays. No audio files, no network.

export class KartAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  tone(freq, dur = 0.12, type = 'square', gain = 0.05, slideTo = null) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  play(eventType) {
    if (!this.ctx || this.muted) return;
    switch (eventType) {
      case 'countdown': this.tone(440, 0.14); break;
      case 'go': this.tone(880, 0.32, 'square', 0.07); break;
      case 'pickup': this.tone(660, 0.09, 'sine', 0.06, 990); break;
      case 'use-item': this.tone(520, 0.1, 'triangle', 0.06, 780); break;
      case 'bank-boost': this.tone(300, 0.28, 'sawtooth', 0.045, 900); break;
      case 'drift-boost': this.tone(500, 0.2, 'sawtooth', 0.04, 1000); break;
      case 'pad-boost': this.tone(700, 0.18, 'sine', 0.06, 1400); break;
      case 'hit': this.tone(220, 0.25, 'square', 0.07, 90); break;
      case 'shield-block': this.tone(980, 0.16, 'sine', 0.06, 620); break;
      case 'lap': this.tone(784, 0.14, 'triangle', 0.06); break;
      case 'finish':
        [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.22, 'triangle', 0.07), i * 130));
        break;
      default: break;
    }
  }
}
