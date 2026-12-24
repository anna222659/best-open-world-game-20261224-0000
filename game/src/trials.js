// The five trials that wake the instruments: turn vanes, race gates, echo a tune, glide rings, follow glow-seeds.
import * as THREE from '../vendor/three.module.min.js';
import { Sculptor } from './sculptor.js';
import { glow } from './materials.js';
import { angleTo } from './noise.js';

/** Shared base: a trial owns its props, offers `spots` to press E at, and says what to do in `hint`. */
class Trial {
  constructor(game, place) { this.game = game; this.place = place; this.group = new THREE.Group(); game.scene.add(this.group); this.spots = []; this.done = false; this.started = false; this.target = null; }
  ground(dx, dz) { const x = this.place.x + dx, z = this.place.z + dz; return new THREE.Vector3(x, this.game.terrain.heightAt(x, z), z); }
  prop(mesh, at) { mesh.position.copy(at); this.group.add(mesh); return mesh; }
  begin() { this.started = true; }
  finish() { this.done = true; this.spots = []; this.target = null; this.game.quests.wake(this.place.id); }
  update() {}
}
export class VaneTrial extends Trial {
  constructor(game, place) {
    super(game, place);
    this.vanes = [[-52, 30], [50, 44], [28, -58]].map(([x, z], i) => {
      const at = this.ground(x, z); this.prop(new Sculptor().post('#d9cdb8', 1.6, 1.1, 1.6, [0, 0, 0], 8).post('#6d5a57', 0.18, 0.14, 7, [0, 1, 0], 6).mesh(), at);
      const arrow = this.prop(new Sculptor().beam('#f2b233', [0, 0, -2.6], [0, 0, 2.4], 0.14).add(new THREE.ConeGeometry(0.75, 1.8, 4).rotateX(Math.PI / 2), '#c4553d', [0, 0, 3]).box('#fff0cc', [0.12, 1.7, 1.7], [0, 0.1, -2.6]).mesh(), at.clone().setY(at.y + 7.6)); this.game.colliders.add(at.x, at.z, 1.5);
      const v = { at, arrow, turn: game.wind.angle + (i + 2) * Math.PI / 4 * (i % 2 ? 1 : -1), set: false }; arrow.rotation.y = v.turn; this.spots.push({ at, r: 4.5, label: 'Turn the vane', use: () => { v.turn += Math.PI / 4; game.audio.pluck(2 + i); } }); return v;
    });
  }
  get hint() { return `Turn the three vanes to point the way the wind blows  ${this.vanes.filter((v) => v.set).length}/3`; }
  update(dt) {
    for (const v of this.vanes) { v.arrow.rotation.y += (v.turn - v.arrow.rotation.y) * Math.min(1, dt * 7); const set = Math.abs(angleTo(v.turn, this.game.wind.angle)) < 0.42; if (set && !v.set) this.game.audio.chime(3); v.set = set; }
    this.target = this.vanes.find((v) => !v.set)?.at; if (this.vanes.every((v) => v.set)) this.finish();
  }
}
/** Touch a chain of glowing marks in order; subclasses set how you must travel and how long you have. */
class ChainTrial extends Trial {
  setMarks(marks, mesh, reach) { this.reach = reach; this.next = 0; this.marks = marks.map((at) => ({ at, mesh: this.prop(mesh(), at) })); this.marks.forEach((m, i) => { const to = this.marks[(i + 1) % marks.length].at; m.mesh.rotation.y = Math.atan2(to.x - m.at.x, to.z - m.at.z); }); }
  allowed() { return true; }
  update(dt, time) {
    if (this.clock > 0 && this.next > 0) { this.clock -= dt; if (this.clock <= 0) { this.next = 0; this.game.hud.toast('The breeze slipped away. Try again from the first gate.'); } }
    this.marks.forEach((m, i) => { m.mesh.visible = this.started && i >= this.next && i <= this.next + this.ahead; m.mesh.scale.setScalar(i === this.next ? 1 + Math.sin(time * 4) * 0.05 : 0.8); });
    const m = this.marks[this.next]; this.target = m.at; if (this.game.focus.distanceTo(m.at) > this.reach) return;
    if (!this.allowed()) return; if (this.next === 0) this.clock = this.limit; this.next++; this.game.audio.chime(this.next); if (this.next === this.marks.length) { this.marks.forEach((q) => { q.mesh.visible = false; }); this.finish(); }
  }
}
export class GateTrial extends ChainTrial {
  constructor(game, place) { super(game, place); this.limit = 62; this.ahead = 2; this.setMarks([0, 1, 2, 3, 4, 5, 6].map((i) => { const a = 2.6 - i * 0.86, r = 112 + (i % 2) * 26; return this.ground(Math.sin(a) * r, Math.cos(a) * r); }), () => { const g = new Sculptor().post('#f4ece0', 0.5, 0.25, 11, [-7, 0, 0], 6).post('#f4ece0', 0.5, 0.25, 11, [7, 0, 0], 6).add(new THREE.ConeGeometry(1.4, 3.4, 3), '#ff7a3d', [-7, 11.6, 0]).add(new THREE.ConeGeometry(1.4, 3.4, 3), '#ff7a3d', [7, 11.6, 0]).mesh(); g.add(new THREE.Mesh(new THREE.TorusGeometry(7, 0.28, 6, 32, Math.PI).translate(0, 10, 0), glow(place.color))); return g; }, 8.5); }
  allowed() { return this.game.riding; }
  get hint() { return this.next ? `Sail the salt gates  ${this.next}/7   ${Math.ceil(this.clock)}s` : 'Bring the sail-cart (F) through the first salt gate'; }
}
export class RingTrial extends ChainTrial {
  constructor(game, place) { super(game, place); this.ahead = 5; const base = this.ground(55, 65); this.setMarks([[78, 40, 62], [71, 62, 100], [64, 100, 128], [57, 150, 112], [50, 200, 84]].map(([h, x, z]) => new THREE.Vector3(place.x + x, Math.max(base.y + h, game.terrain.heightAt(place.x + x, place.z + z) + 11), place.z + z)), () => new THREE.Mesh(new THREE.TorusGeometry(6, 0.45, 8, 36), glow(place.color)), 8); }
  allowed() { return this.game.player.gliding; }
  get hint() { return this.next ? `Glide the frost rings  ${this.next}/5` : 'Jump into the warm updraft, open the kite-cape (Space twice), rise to the first ring'; }
}
export class SeedTrial extends ChainTrial {
  constructor(game, place) { super(game, place); this.ahead = 0; this.setMarks([[70, 40], [120, -40], [50, -115], [-60, -120], [-115, -20], [-20, 62]].map(([x, z]) => { const p = this.ground(x, z); p.y = Math.max(p.y, 0) + 1.8; return p; }), () => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.8, 1), glow('#f0d8ff')), new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1.4, 60, 8, 1, true).translate(0, 30, 0), glow(place.color, 0.35))); return g; }, 4.5); }
  get hint() { return `Follow the glow-seeds through the cap-wood  ${this.next}/6`; }
}
export class EchoTrial extends Trial {
  constructor(game, place) {
    super(game, place); this.tune = [0, 2, 1, 3, 2]; this.heard = 0; this.showing = -1; this.wait = 0;
    this.stones = [['#ffd34d', -18, 46], ['#ff6a3d', -6, 52], ['#4fd0d8', 6, 52], ['#c58bff', 18, 46]].map(([c, x, z], i) => { const at = this.ground(x, z); this.prop(new Sculptor().post('#8e3a2c', 1.6, 1.2, 2.6, [0, 0, 0], 6).mesh(), at); const orb = this.prop(new THREE.Mesh(new THREE.IcosahedronGeometry(0.9, 1), glow(c)), at.clone().setY(at.y + 3.6)); this.spots.push({ at, r: 4, label: 'Strike the singing stone', use: () => this.strike(i) }); return { orb, flash: 0, at }; });
    this.spots.push({ at: this.ground(0, 38), r: 4, label: 'Listen to the gong', use: () => this.sing() });
  }
  begin() { super.begin(); this.sing(); }
  sing() { this.showing = 0; this.wait = 1; this.heard = 0; }
  ring(i) { this.stones[i].flash = 1; this.game.audio.pluck([0, 2, 4, 6][i]); }
  strike(i) { if (this.showing >= 0) return; this.ring(i); if (this.tune[this.heard] !== i) { this.game.hud.toast('Not quite. Listen once more.'); this.sing(); return; } if (++this.heard === this.tune.length) this.finish(); }
  get hint() { return this.showing >= 0 ? 'Listen: watch which stones light up…' : `Strike the stones in the same order  ${this.heard}/5`; }
  update(dt) { this.target = this.stones[1].at; for (const s of this.stones) { s.flash = Math.max(0, s.flash - dt * 1.6); s.orb.scale.setScalar(0.65 + s.flash * 1.1); } if (this.showing >= 0 && (this.wait -= dt) <= 0) { if (this.showing >= this.tune.length) this.showing = -1; else { this.ring(this.tune[this.showing++]); this.wait = 0.75; } } }
}
export const TRIALS = { amberfold: VaneTrial, saltglass: GateTrial, cinder: EchoTrial, palefell: RingTrial, mossmere: SeedTrial };
