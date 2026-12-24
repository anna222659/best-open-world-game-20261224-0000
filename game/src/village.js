// Tarrow Landing and the roadside: houses, quay, lamps, signposts and hearths (rest and fast travel).
import * as THREE from '../vendor/three.module.min.js';
import { HOME, JUNCTIONS, PLACES, REGIONS } from './config.js';
import { Sculptor } from './sculptor.js';
import { glow } from './materials.js';
import { randomStream } from './noise.js';

const ROOFS = ['#c4553d', '#3f7f8c', '#d9913b', '#7b5a94'];
export class Village {
  constructor(scene, terrain, colliders) {
    this.terrain = terrain; const s = new Sculptor(), panes = new Sculptor(), rand = randomStream(12);
    const house = (x, z, turn, w, h, d, roof) => {
      const y = terrain.heightAt(x, z), c = Math.cos(turn), n = Math.sin(turn), at = (a, b, e) => [x + a * c + e * n, y + b, z - a * n + e * c];
      s.box('#b7a68f', [w + 0.6, 2, d + 0.6], at(0, 0, 0), [0, turn, 0]).box('#f6ead2', [w, h, d], at(0, h / 2 + 0.8, 0), [0, turn, 0]);
      const tri = new THREE.CylinderGeometry(0.01, 1, 1, 4, 1).rotateY(Math.PI / 4); s.add(tri, roof, at(0, h + 0.8 + w * 0.3, 0), [0, turn, 0], [w * 0.86, w * 0.62, d * 0.86]);
      s.box('#7b5640', [1.5, 2.6, 0.3], at(0, 2.1, d / 2), [0, turn, 0]).box('#93836c', [1, 3, 1], at(w * 0.24, h + w * 0.36 + 1, 0), [0, turn, 0]);
      for (const a of [-0.3, 0.3]) panes.box('#ffd98a', [1.1, 1.3, 0.2], at(a * w, 2.9, d / 2 + 0.05), [0, turn, 0]);
      colliders.add(x, z, Math.max(w, d) * 0.55);
    };
    for (let i = 0; i < 13; i++) { const a = -0.7 + i * 0.36, r = 40 + (i % 3) * 13; house(HOME.x + Math.cos(a) * r, HOME.z + Math.sin(a) * r * 0.8, -a - Math.PI / 2, 7 + rand() * 3, 4.4 + rand() * 2.4, 6 + rand() * 2, ROOFS[i % 4]); }
    this.quay(s); this.signposts(s);
    this.hearths = this.lightHearths(scene, s); scene.add(s.mesh());
    this.windows = new THREE.Mesh(panes.geometry(), glow('#ffd98a')); scene.add(this.windows);
  }
  quay(s) {
    const z0 = HOME.z + 70; for (let i = 0; i < 26; i++) s.box(i % 2 ? '#a67c55' : '#94694a', [7, 0.4, 3.8], [HOME.x - 20, 3, z0 + i * 4]);
    for (let i = 0; i < 9; i++) for (const x of [-3.2, 3.2]) s.post('#6d4d38', 0.4, 0.4, 12, [HOME.x - 20 + x, -8, z0 + i * 12], 6);
    for (const [x, z, c] of [[-34, 142, '#c4553d'], [-8, 160, '#3f7f8c']]) s.add(new THREE.SphereGeometry(3, 8, 5, 0, 6.3, Math.PI / 2, Math.PI / 2), '#7b5640', [HOME.x + x, 1.2, HOME.z + z], [0, 0.4, 0], [0.7, 0.7, 1.8]).beam('#6d4d38', [HOME.x + x, 0, HOME.z + z], [HOME.x + x, 11, HOME.z + z], 0.2).add(new THREE.ConeGeometry(3, 8, 3), c, [HOME.x + x, 6.6, HOME.z + z], [0, 0.6, 0], [1, 1, 0.12]);
  }
  signposts(s) {
    for (const [x, z] of Object.values(JUNCTIONS)) { const y = this.terrain.heightAt(x + 7, z); s.post('#7b5640', 0.16, 0.13, 3.4, [x + 7, y, z], 5); PLACES.slice(0, 4).forEach((p, i) => s.box(p.color, [1.7, 0.32, 0.1], [x + 7, y + 3.1 - i * 0.42, z], [0, Math.atan2(p.x - x, p.z - z) + Math.PI / 2, 0])); }
  }
  lightHearths(scene, s) {
    return [HOME, ...REGIONS, { id: 'foot', name: 'Spirefoot', x: JUNCTIONS.foot[0], z: JUNCTIONS.foot[1] - 34 }].map((p) => {
      const x = p.x + 14, z = p.z + 44, y = this.terrain.heightAt(x, z);
      s.post('#8b827d', 1.7, 1.4, 0.8, [x, y - 0.1, z], 8); for (const a of [0, 2.1, 4.2]) s.beam('#5f4635', [x + Math.sin(a), y + 0.6, z + Math.cos(a)], [x, y + 1.7, z], 0.16);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.6, 2, 6).translate(0, 1, 0), glow('#ffb347')); flame.position.set(x, y + 0.7, z); flame.visible = p === HOME; scene.add(flame);
      return { id: p.id, name: p.name, x, z, lit: p === HOME, flame };
    });
  }
  update(time, night) { this.windows.material.color.setHSL(0.11, 0.9, 0.28 + night * 0.45); for (const h of this.hearths) { h.flame.visible = h.lit; h.flame.scale.set(1, 0.85 + Math.sin(time * 9 + h.x) * 0.2, 1); } }
}
