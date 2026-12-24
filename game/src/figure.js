// The walking figure used for the player and the island's folk: hat, cloak, satchel, limbs, streaming scarf, kite-cape.
import * as THREE from '../vendor/three.module.min.js';
import { Sculptor } from './sculptor.js';
import { cloth } from './materials.js';

export class Figure {
  constructor({ cloak = '#2f6f8f', trim = '#f3d9a0', hat = '#c4553d', scarf = '#ff7a3d', glider = false } = {}) {
    this.root = new THREE.Group(); this.body = new THREE.Group(); this.root.add(this.body); this.phase = 0;
    const s = new Sculptor().post(cloak, 0.44, 0.2, 0.95, [0, 0.62, 0], 9).post(trim, 0.46, 0.44, 0.09, [0, 0.58, 0], 9).post(trim, 0.27, 0.2, 0.12, [0, 1.42, 0], 8)
      .ball('#e8b48c', 0.19, [0, 1.7, 0.02], 1, 2).ball('#4a2f27', 0.2, [0, 1.73, -0.05], [1, 1, 0.9], 1).post(hat, 0.43, 0.38, 0.05, [0, 1.8, 0], 12).post(hat, 0.23, 0.08, 0.34, [0, 1.84, 0], 9).post(trim, 0.24, 0.225, 0.07, [0, 1.85, 0], 9)
      .box('#8a5a3c', [0.3, 0.26, 0.15], [0.3, 0.98, -0.18], [0, 0.7, 0]).beam('#5f4635', [0.22, 1, -0.16], [-0.17, 1.45, 0.06], 0.03);
    this.body.add(s.mesh(cloth));
    const limb = (color, end, r, len, at) => { const m = new Sculptor().post(color, r * 0.8, r, len, [0, -len, 0], 6).ball(end, r * 1.25, [0, -len, r * 0.5], [1, 0.8, 1.4], 1).mesh(cloth); m.position.set(...at); this.body.add(m); return m; };
    this.legs = [-0.13, 0.13].map((x) => limb('#54453f', '#3a2c28', 0.085, 0.68, [x, 0.75, 0])); this.arms = [-0.25, 0.25].map((x) => limb(cloak, '#e8b48c', 0.075, 0.55, [x, 1.38, 0]));
    this.scarf = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshLambertMaterial({ color: scarf, side: THREE.DoubleSide, emissive: scarf, emissiveIntensity: 0.25 }));
    this.links = Array.from({ length: 9 }, () => new THREE.Vector3()); this.scarfPoints = new Float32Array(9 * 6);
    this.scarf.geometry.setAttribute('position', new THREE.BufferAttribute(this.scarfPoints, 3)); this.scarf.geometry.setIndex(Array.from({ length: 8 }, (_, i) => [i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2]).flat()); this.scarf.frustumCulled = false; this.scarf.castShadow = true;
    if (glider) { this.kite = this.stitchKite(); this.body.add(this.kite); }
  }
  stitchKite() {
    const g = new Sculptor(), colors = ['#ff7a3d', '#fff0cc', '#2f8f9f', '#fff0cc', '#ff7a3d'];
    for (let i = 0; i < 10; i++) { const a = (i - 5) / 5, b = (i - 4) / 5, y = (t) => 2.95 - t * t * 0.75, tri = (...p) => new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p.flat(), 3)); const front = (t) => [t * 2.7, y(t), 0.75 - t * t * 0.7], tail = (t) => [t * 2.3, y(t) - 0.12, -0.75 - Math.abs(Math.sin(t * 7)) * 0.35]; for (const q of [tri(front(a), tail(a), front(b)), tri(front(b), tail(a), tail(b))]) { q.computeVertexNormals(); g.add(q, colors[i >> 1]); } }
    for (const x of [-0.25, 0.25]) g.beam('#5f4635', [x, 1.95, 0.1], [x * 5, 2.72, 0.35], 0.025); g.beam('#5f4635', [-0.45, 1.95, 0.1], [0.45, 1.95, 0.1], 0.03);
    return g.mesh(cloth);
  }
  /** pose: 'walk' | 'air' | 'glide' | 'sit'. */
  animate(dt, pose, speed, wind, time) {
    this.phase += dt * Math.min(15, 3.4 + speed * 1.15); const swing = pose === 'walk' ? Math.min(1, speed / 6) : 0, a = Math.sin(this.phase) * 0.85 * swing;
    const legs = pose === 'sit' ? [-1.4, -1.4] : pose === 'glide' ? [0.45 + Math.sin(time * 2) * 0.1, 0.62] : pose === 'air' ? [-0.6, 0.4] : [a, -a], arms = pose === 'glide' ? [-2.95, -2.95] : pose === 'sit' ? [-0.9, -0.9] : pose === 'air' ? [-0.9, -0.6] : [-a * 0.8, a * 0.8], k = Math.min(1, dt * 14);
    [0, 1].forEach((i) => { this.legs[i].rotation.x += (legs[i] - this.legs[i].rotation.x) * k; this.arms[i].rotation.x += (arms[i] - this.arms[i].rotation.x) * k; });
    this.body.position.y = Math.abs(Math.cos(this.phase)) * 0.09 * swing + Math.sin(time * 1.7) * 0.012; this.body.rotation.x += ((pose === 'glide' ? 0.5 : swing * Math.min(0.24, speed * 0.02)) - this.body.rotation.x) * k;
    if (this.kite) this.kite.visible = pose === 'glide';
    this.root.updateMatrixWorld(); this.flowScarf(dt, wind, time);
  }
  flowScarf(dt, wind, time) {
    const L = this.links; L[0].set(0, 1.5, -0.2).applyMatrix4(this.body.matrixWorld);
    if (L[0].distanceTo(L[1]) > 6) for (let i = 1; i < 9; i++) L[i].copy(L[0]).add(new THREE.Vector3(wind.x * i * 0.2, 0, wind.z * i * 0.2));
    for (let i = 1; i < 9; i++) { L[i].x += wind.x * dt * 2.2; L[i].z += wind.z * dt * 2.2; L[i].y += (Math.sin(time * 7 - i * 0.8) * 1.1 - 0.55) * dt; const d = L[i].clone().sub(L[i - 1]); L[i].copy(L[i - 1]).add(d.setLength(Math.min(0.24, Math.max(0.2, d.length())))); }
    L.forEach((p, i) => this.scarfPoints.set([p.x, p.y + 0.11, p.z, p.x, p.y - 0.11 + i * 0.006, p.z], i * 6)); this.scarf.geometry.attributes.position.needsUpdate = true; this.scarf.geometry.computeVertexNormals();
  }
}
