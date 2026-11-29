// Ember Clash — synthesized sound effects with plain WebAudio, no audio files.
// One job: short bleeps and thuds so hits, jumps and KOs feel alive.
export class Sound {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.enabled) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur, vol, lowpass) {
    if (!this.enabled) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass || 1200;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(t0);
  }

  swing() { this.noise(0.09, 0.10, 2400); }
  hitLight() { this.tone(180, 0.08, 'square', 0.16, 90); this.noise(0.06, 0.14, 900); }
  hitHeavy() { this.tone(110, 0.16, 'square', 0.22, 45); this.noise(0.14, 0.22, 700); }
  block() { this.tone(320, 0.06, 'triangle', 0.12, 240); }
  jump() { this.tone(300, 0.10, 'sine', 0.08, 560); }
  special() { this.tone(520, 0.22, 'sawtooth', 0.12, 1400); this.noise(0.2, 0.08, 3200); }
  ko() { this.tone(70, 0.5, 'sine', 0.3, 30); this.noise(0.4, 0.3, 500); }
  round() { this.tone(440, 0.12, 'triangle', 0.14); setTimeout(() => this.tone(660, 0.18, 'triangle', 0.14), 120); }
}
