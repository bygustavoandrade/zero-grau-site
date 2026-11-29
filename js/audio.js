// Synthesised ambience (no audio files): wind for the landscape, cold hum for products, airy pad for the room.
export class Ambience {
  constructor() { this.ctx = null; this.on = false; this.levels = { wind: 0, hum: 0, pad: 0 }; }
  start() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      const ctx = (this.ctx = new AC());
      const len = ctx.sampleRate * 4, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
      const noise = ctx.createBufferSource(); noise.buffer = buf; noise.loop = true;
      const lp = ctx.createBiquadFilter(); lp.type = 'bandpass'; lp.frequency.value = 500; lp.Q.value = 0.6;
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.08; const lfoG = ctx.createGain(); lfoG.gain.value = 260; lfo.connect(lfoG).connect(lp.frequency);
      this.windGain = ctx.createGain(); this.windGain.gain.value = 0;
      noise.connect(lp).connect(this.windGain);
      // hum
      this.humGain = ctx.createGain(); this.humGain.gain.value = 0;
      [55, 110.4, 164.8].forEach((f, i) => { const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f; const g = ctx.createGain(); g.gain.value = 0.25 / (i + 1); o.connect(g).connect(this.humGain); o.start(); });
      // pad
      this.padGain = ctx.createGain(); this.padGain.gain.value = 0;
      [261.6, 329.6, 392, 493.9].forEach((f) => { const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f / 2; const g = ctx.createGain(); g.gain.value = 0.06; o.connect(g).connect(this.padGain); o.start(); });
      this.master = ctx.createGain(); this.master.gain.value = 0;
      [this.windGain, this.humGain, this.padGain].forEach((g) => g.connect(this.master));
      this.master.connect(ctx.destination);
      noise.start(); lfo.start();
    }
    this.ctx.resume();
    this.on = true;
    this.master.gain.setTargetAtTime(0.5, this.ctx.currentTime, 0.4);
    return true;
  }
  stop() { if (!this.ctx) return; this.on = false; this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.2); }
  toggle() { return this.on ? (this.stop(), false) : this.start(); }
  set(name, v) {
    if (!this.ctx) return;
    const g = name === 'wind' ? this.windGain : name === 'hum' ? this.humGain : this.padGain;
    g.gain.setTargetAtTime(v, this.ctx.currentTime, 0.15);
  }
}
