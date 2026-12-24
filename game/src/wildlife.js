// Small lives: gull flocks that circle the landmarks and woolly dunmocks that graze and bolt.
import * as THREE from '../vendor/three.module.min.js';
import { PLACES, REGIONS } from './config.js';
import { randomStream } from './noise.js';
import { Sculptor } from './sculptor.js';
import { cloth, solid } from './materials.js';

export class Wildlife {
  constructor(scene, terrain) {
    this.terrain = terrain; this.o = new THREE.Object3D(); const rand = randomStream(31);
    const wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.5, 0, 0, -0.4, 2, 0.5, -0.3, 0, 0, 0.5, -2, 0.5, -0.3, 0, 0, -0.4], 3)); wing.setAttribute('color', new THREE.Float32BufferAttribute(Array(18).fill(1), 3)); wing.computeVertexNormals();
    this.gulls = Array.from({ length: 70 }, (_, i) => ({ home: PLACES[i % PLACES.length], r: 40 + rand() * 60, h: 45 + rand() * 45, a: rand() * 6.3, v: 0.12 + rand() * 0.12 })); this.flock = new THREE.InstancedMesh(wing, cloth, 70); this.flock.frustumCulled = false; scene.add(this.flock);
    const s = new Sculptor().ball('#f3ead8', 0.8, [0, 1.1, 0], [0.85, 0.8, 1.25]).ball('#54453f', 0.33, [0, 1.35, 1.1], [0.8, 1, 1.1]); for (const x of [-0.35, 0.35]) for (const z of [-0.5, 0.5]) s.post('#54453f', 0.09, 0.09, 0.7, [x, 0, z], 5); for (const x of [-0.3, 0.3]) s.beam('#d9a441', [x * 0.6, 1.6, 1], [x * 1.8, 2, 0.8], 0.07, 0.02);
    this.beasts = Array.from({ length: 48 }, (_, i) => { const p = [REGIONS[0], PLACES[5], REGIONS[4], REGIONS[3]][i % 4], a = rand() * 6.3, r = 85 + rand() * 60; return { x: p.x + Math.cos(a) * r, z: p.z + Math.sin(a) * r, yaw: rand() * 6.3, run: 0, t: rand() * 5 }; }); this.herd = new THREE.InstancedMesh(s.geometry(), solid, 48); this.herd.castShadow = true; this.herd.frustumCulled = false; scene.add(this.herd);
  }
  update(dt, time, focus) {
    const o = this.o; this.gulls.forEach((g, i) => { const a = g.a + time * g.v; o.position.set(g.home.x + Math.cos(a) * g.r, g.home.y + g.h + Math.sin(time * 0.6 + i) * 4, g.home.z + Math.sin(a) * g.r); o.rotation.set(0, -a, 0.25); o.scale.set(1, Math.sin(time * 6 + i * 2) * 1.6, 1); o.updateMatrix(); this.flock.setMatrixAt(i, o.matrix); }); this.flock.instanceMatrix.needsUpdate = true;
    this.beasts.forEach((b, i) => { const dx = b.x - focus.x, dz = b.z - focus.z; if (dx * dx + dz * dz < 150) { b.run = 2.5; b.yaw = Math.atan2(dx, dz); } b.run -= dt; if ((b.t -= dt) < 0) { b.t = 3 + (i % 5); b.yaw += Math.sin(time + i) * 1.5; } const v = b.run > 0 ? 8 : b.t < 1.5 ? 0.8 : 0, x = b.x + Math.sin(b.yaw) * v * dt, z = b.z + Math.cos(b.yaw) * v * dt, h = this.terrain.heightAt(x, z); if (h > 2.5) { b.x = x; b.z = z; } else b.yaw += 2; o.position.set(b.x, this.terrain.heightAt(b.x, b.z) + (b.run > 0 ? Math.abs(Math.sin(time * 14)) * 0.4 : 0), b.z); o.rotation.set(0, b.yaw, 0); o.scale.setScalar(1.1); o.updateMatrix(); this.herd.setMatrixAt(i, o.matrix); }); this.herd.instanceMatrix.needsUpdate = true;
  }
}
