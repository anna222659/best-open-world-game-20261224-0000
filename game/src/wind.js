// The wind itself: direction, strength by region, updraft columns, and the visible streaks that show it.
import * as THREE from '../vendor/three.module.min.js';
import { REGIONS, SPIRE } from './config.js';
import { smooth } from './noise.js';
import { glow, shared } from './materials.js';

export class WindField {
  constructor(scene, terrain) {
    this.terrain = terrain; this.angle = 1.1; this.dir = new THREE.Vector3(); this.time = 0; this.awake = new Set();
    this.vents = [
      { x: 95, z: -655, r: 13, top: 105, needs: 'always' }, { x: -100, z: 640, r: 12, top: 70, needs: 'always' },
      { x: -505, z: 455, r: 14, top: 120, needs: 'amberfold' }, { x: 540, z: 440, r: 14, top: 130, needs: 'saltglass' }, { x: 585, z: -280, r: 14, top: 130, needs: 'cinder' }, { x: -580, z: -285, r: 14, top: 125, needs: 'mossmere' },
      { x: SPIRE.x, z: SPIRE.z + 205, r: 20, top: 235, needs: 'all' },
    ];
    for (const v of this.vents) {
      v.y = terrain.heightAt(v.x, v.z); v.rings = new THREE.Group(); v.rings.position.set(v.x, v.y, v.z);
      for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(new THREE.TorusGeometry(v.r * 0.75, 0.16, 4, 30, 3.6).rotateX(Math.PI / 2), glow('#fff6d8', 0.5)); m.userData.offset = i / 12; v.rings.add(m); }
      scene.add(v.rings);
    }
    this.streaks = Array.from({ length: 46 }, () => ({ x: 0, y: 0, z: 0, life: 0, seed: Math.random() * 9 })); this.lines = new Float32Array(46 * 7 * 6);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.lines, 3)); this.streakMesh = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.42, depthWrite: false })); this.streakMesh.frustumCulled = false; scene.add(this.streakMesh);
  }
  isOpen(v) { return v.needs === 'always' || (v.needs === 'all' ? REGIONS.every((r) => this.awake.has(r.id)) : this.awake.has(v.needs)); }
  /** 0.3 in the stillness, up to about 1.2 where instruments play. */
  strengthAt(x, z) { let s = 0.3 + this.awake.size * 0.05; for (const r of REGIONS) if (this.awake.has(r.id)) s += 0.55 * smooth(420, 180, Math.hypot(r.x - x, r.z - z)); return Math.min(1.3, this.awake.has('spire') ? 1.2 : s) * (0.92 + Math.sin(this.time * 0.5 + x * 0.01) * 0.08); }
  liftAt(p) { for (const v of this.vents) if (this.isOpen(v) && Math.hypot(v.x - p.x, v.z - p.z) < v.r && p.y < v.y + v.top) return 13; return 0; }
  update(dt, focus) {
    this.time += dt; this.angle = 1.1 + Math.sin(this.time * 0.012) * 0.7; this.dir.set(Math.sin(this.angle), 0, Math.cos(this.angle)); const power = this.strengthAt(focus.x, focus.z);
    shared.wind.value.set(this.dir.x, this.dir.z); shared.gust.value = power; shared.time.value = this.time;
    for (const v of this.vents) { v.rings.visible = this.isOpen(v); for (const m of v.rings.children) { const t = (m.userData.offset + this.time * 0.09) % 1; m.position.y = t * v.top; m.rotation.y = this.time * 2.4 + t * 9; m.scale.setScalar(0.65 + t * 0.6); m.material.opacity = 0.65 * Math.sin(t * Math.PI); } }
    this.streaks.forEach((s, i) => {
      s.life -= dt; if (s.life <= 0 || Math.hypot(s.x - focus.x, s.z - focus.z) > 75) { s.x = focus.x + (Math.random() - 0.5) * 110; s.z = focus.z + (Math.random() - 0.5) * 110; s.y = Math.max(this.terrain.heightAt(s.x, s.z), focus.y - 8) + 1 + Math.random() * 13; s.life = 1.5 + Math.random() * 3; }
      s.x += this.dir.x * dt * (6 + power * 18); s.z += this.dir.z * dt * (6 + power * 18); const len = 0.4 + power * 1.3, at = (k) => [s.x - this.dir.x * k * len, s.y + Math.sin(this.time * 2 + s.seed - k * 0.5) * 0.35, s.z - this.dir.z * k * len];
      for (let k = 0; k < 7; k++) { this.lines.set(at(k), (i * 7 + k) * 6); this.lines.set(at(k + 1), (i * 7 + k) * 6 + 3); }
    });
    this.streakMesh.geometry.attributes.position.needsUpdate = true; this.streakMesh.material.opacity = 0.12 + power * 0.3;
  }
}
