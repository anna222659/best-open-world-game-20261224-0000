// All sound is synthesised here: wind, steps, plucks, and a soft score that gains a voice per instrument woken.
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
export class Soundscape {
  constructor() { this.ctx = null; this.voices = 0; this.beat = 0; this.next = 0; this.stride = 0; }
  start() {
    if (this.ctx) return; const c = this.ctx = new AudioContext(); this.out = c.createGain(); this.out.gain.value = 0.55; this.out.connect(c.destination); this.echo = c.createDelay(1); this.echo.delayTime.value = 0.42; const back = c.createGain(); back.gain.value = 0.38; this.echo.connect(back).connect(this.echo); this.echo.connect(this.out);
    const b = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.hiss = b; const n = c.createBufferSource(); n.buffer = b; n.loop = true; this.filter = c.createBiquadFilter(); this.filter.type = 'bandpass'; this.filter.Q.value = 0.8; this.breath = c.createGain(); this.breath.gain.value = 0; n.connect(this.filter).connect(this.breath).connect(this.out); n.start();
  }
  tone(semi, { type = 'triangle', len = 1.2, vol = 0.12, when = 0, attack = 0.01 } = {}) { if (!this.ctx) return; const c = this.ctx, t = c.currentTime + when, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = 220 * 2 ** (semi / 12); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0005, t + len); o.connect(g); g.connect(this.out); g.connect(this.echo); o.start(t); o.stop(t + len + 0.05); }
  pluck(i) { this.tone(SCALE[i % 10] + 12, { vol: 0.2 }); }
  chime(n) { [0, 2, 4].forEach((k, i) => this.tone(SCALE[(n + k) % 10] + 24, { type: 'sine', when: i * 0.09, vol: 0.13 })); }
  wake(n) { this.voices = n; [0, 7, 12, 16, 19, 24].forEach((s, i) => this.tone(s - 12, { type: i % 2 ? 'sine' : 'sawtooth', len: 5, vol: i % 2 ? 0.16 : 0.05, when: i * 0.16, attack: 0.3 })); }
  puff(freq, vol, len) { if (!this.ctx) return; const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.hiss; f.type = 'lowpass'; f.frequency.value = freq; g.gain.setValueAtTime(vol, c.currentTime); g.gain.exponentialRampToValueAtTime(0.0005, c.currentTime + len); s.connect(f).connect(g).connect(this.out); s.start(0, Math.random() * 2, len); }
  mute() { if (this.ctx) this.out.gain.value = this.out.gain.value > 0 ? 0 : 0.55; }
  update(dt, { power, speed, grounded, riding }) {
    if (!this.ctx) return; const now = this.ctx.currentTime; this.breath.gain.setTargetAtTime(0.03 + power * 0.06 + speed * 0.003, now, 0.4); this.filter.frequency.setTargetAtTime(260 + power * 260 + speed * 16, now, 0.4);
    if (grounded && !riding && speed > 1) { this.stride += speed * dt; if (this.stride > 2.3) { this.stride = 0; this.puff(500, 0.12, 0.09); } }
    if (now < this.next) return; this.next = now + 0.46; const b = this.beat++, root = [0, -3, -5, 2][Math.floor(b / 16) % 4]; if (b % 8 === 0) for (const s of [0, 7, 12]) this.tone(root + s - 12, { type: 'sine', len: 4.4, vol: 0.05, attack: 1.2 });
    if ((b * 5) % 8 < 2 + this.voices) this.tone(root + SCALE[(b * 7 + (b >> 3)) % (4 + this.voices)] + 12, { len: 1.5, vol: 0.035 + (b % 4 === 0 ? 0.02 : 0) }); if (this.voices > 2 && b % 4 === 2) this.tone(root + 24 + SCALE[(b >> 2) % 5], { type: 'sine', vol: 0.025, len: 2 });
  }
}
