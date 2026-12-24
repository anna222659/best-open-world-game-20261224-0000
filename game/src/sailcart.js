// The sail-cart: a three-wheeled land yacht. Pedal in still air; trim across the wind to fly.
import * as THREE from '../vendor/three.module.min.js';
import { CART, HALF } from './config.js';
import { angleTo, clamp, smooth } from './noise.js';
import { Sculptor } from './sculptor.js';
import { cloth } from './materials.js';

export class SailCart {
  constructor(scene, terrain, wind, colliders) {
    Object.assign(this, { terrain, wind, colliders }); this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3(); this.yaw = Math.PI; this.steer = 0; this.fill = 0; this.root = new THREE.Group(); this.normal = new THREE.Vector3(0, 1, 0); this.build(); scene.add(this.root);
  }
  build() {
    const s = new Sculptor().add(new THREE.SphereGeometry(1, 10, 6, 0, 6.3, Math.PI / 2, Math.PI / 2), '#a8653a', [0, 1.25, 0.1], [0, 0, 0], [0.75, 0.75, 2.1]).ring('#f3d9a0', 1, 0.07, [0, 1.25, 0.1], [Math.PI / 2, 0, 0]).box('#c98a52', [1.1, 0.12, 1.1], [0, 1.02, -0.75]).beam('#6d4d38', [-1.75, 0.62, -0.9], [1.75, 0.62, -0.9], 0.09).beam('#6d4d38', [0, 0.9, 1.4], [0, 0.6, 2.5], 0.1).beam('#6d4d38', [0, 0.9, 0.5], [0, 7.2, 0.35], 0.11, 0.06).ball('#d9a441', 0.16, [0, 7.25, 0.35]).beam('#6d4d38', [0, 1.3, 1.9], [0, 1.9, 3.1], 0.07, 0.03);
    s.pieces[1][0].applyMatrix4(new THREE.Matrix4().makeScale(0.75, 1, 2.1)); this.root.add(s.mesh(cloth));
    this.wheels = [[-1.75, -0.9], [1.75, -0.9], [0, 2.5]].map(([x, z]) => { const w = new Sculptor().ring('#4a3830', 0.55, 0.09, [0, 0, 0], [0, Math.PI / 2, 0], Math.PI * 2, 16); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4; w.beam('#d9a441', [0, -Math.cos(a) * 0.52, -Math.sin(a) * 0.52], [0, Math.cos(a) * 0.52, Math.sin(a) * 0.52], 0.035, 0.035, 4); } const hub = new THREE.Group(); hub.position.set(x, 0.62, z); const m = w.mesh(cloth); hub.add(m); this.root.add(hub); return { hub, m }; });
    this.boom = new THREE.Group(); this.boom.position.set(0, 0, 0.4); this.root.add(this.boom); this.boom.add(new Sculptor().beam('#6d4d38', [0, 1.95, 0], [0, 1.95, -3.1], 0.07).mesh(cloth));
    const rows = 9, cols = 6, g = new THREE.PlaneGeometry(1, 1, cols, rows).toNonIndexed(), c = [], bands = ['#ff7a3d', '#fff0cc', '#fff0cc', '#2f8f9f', '#fff0cc', '#fff0cc', '#ff7a3d', '#ffb347', '#ffb347'].map((x) => new THREE.Color(x)); this.sailUV = g.attributes.uv.array.slice();
    for (let i = 0; i < g.attributes.position.count; i += 3) { const v = (this.sailUV[i * 2 + 1] + this.sailUV[i * 2 + 3] + this.sailUV[i * 2 + 5]) / 3, b = bands[Math.min(8, Math.floor(v * rows))]; for (let k = 0; k < 3; k++) c.push(b.r, b.g, b.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); this.sail = new THREE.Mesh(g, cloth.clone()); this.sail.material.emissive.set('#4a2f18'); this.sail.castShadow = true; this.sail.frustumCulled = false; this.boom.add(this.sail);
  }
  get speed() { return Math.hypot(this.vel.x, this.vel.z); }
  /** Share of the wind the sail can use: best across it, good before it, almost nothing straight into it. */
  trim() { const off = Math.abs(angleTo(this.wind.angle, this.yaw)); return off < 1.6 ? 0.8 + 0.2 * Math.sin(off) : Math.max(0.08, smooth(2.75, 1.6, off)); }
  place(x, z, yaw) { this.pos.set(x, this.terrain.heightAt(x, z), z); this.yaw = yaw; this.vel.set(0, 0, 0); this.normal.set(0, 1, 0); }
  update(dt, input) {
    const go = input ? input.axisY : 0, side = input ? input.axisX : 0, power = this.wind.strengthAt(this.pos.x, this.pos.z), fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    let along = this.vel.x * fx + this.vel.z * fz, slip = this.vel.x * fz - this.vel.z * fx; const road = this.terrain.onRoad(this.pos.x, this.pos.z) > 0.4;
    this.steer += (side - this.steer) * Math.min(1, dt * 6); this.yaw -= this.steer * CART.turn * clamp(Math.abs(along) / 7, 0, 1) * Math.sign(along || 1) * dt / (1 + Math.abs(along) * 0.025);
    this.fill += ((go > 0 ? this.trim() * power : 0.05) - this.fill) * Math.min(1, dt * 2);
    along += (go > 0 ? CART.push + CART.sail * this.fill : go < 0 ? (along > 0.5 ? -22 : -6) : 0) * (input?.run ? 1.12 : 1) * dt; this.terrain.normalAt(this.pos.x, this.pos.z, this.normal, 2.4);
    along += (this.normal.x * fx + this.normal.z * fz) * 15 * dt; along -= along * (road ? 0.62 : 0.9) * dt + Math.sign(along) * Math.min(Math.abs(along), (input ? 0.4 : 7) * dt); if (this.terrain.heightAt(this.pos.x, this.pos.z) < 0.4) along *= Math.exp(-dt * 4);
    slip *= Math.exp(-dt * (input?.held('jump') ? 1.2 : CART.grip)); this.vel.x = Math.sin(this.yaw) * along + Math.cos(this.yaw) * slip; this.vel.z = Math.cos(this.yaw) * along - Math.sin(this.yaw) * slip;
    this.pos.x += this.vel.x * dt; this.pos.z += this.vel.z * dt; if (this.colliders.resolve(this.pos, 1.3)) this.vel.multiplyScalar(Math.exp(-dt * 6));
    this.pos.x = clamp(this.pos.x, 60 - HALF, HALF - 60); this.pos.z = clamp(this.pos.z, 60 - HALF, HALF - 60);
    const h = this.terrain.heightAt(this.pos.x, this.pos.z); this.vel.y -= 24 * dt; this.pos.y += this.vel.y * dt; if (this.pos.y <= h || this.pos.y < h + 0.25) { const climb = (h - this.pos.y) / Math.max(dt, 0.004); this.pos.y = h; this.vel.y = clamp(climb, -4, 5); }
    this.draw(dt, along);
  }
  draw(dt, along) {
    const up = this.up ??= new THREE.Vector3(0, 1, 0); up.lerp(this.normal, Math.min(1, dt * 8)).normalize(); const f = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw)), r = new THREE.Vector3().crossVectors(up, f).normalize(); f.crossVectors(r, up);
    this.root.position.copy(this.pos); this.root.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(r, up, f)); this.root.rotateZ(clamp(this.steer * along * 0.007, -0.16, 0.16)); this.wheels.forEach(({ hub, m }, i) => { m.rotation.x += along * dt / 0.6; if (i === 2) hub.rotation.y = -this.steer * 0.45; });
    const off = angleTo(this.yaw, this.wind.angle), swing = clamp(-off * 0.45, -1.05, 1.05); this.boom.rotation.y += (swing - this.boom.rotation.y) * Math.min(1, dt * 3);
    const p = this.sail.geometry.attributes.position, belly = (0.25 + this.fill * 0.95) * (swing > 0 ? 1 : -1); for (let i = 0; i < p.count; i++) { const u = this.sailUV[i * 2], v = this.sailUV[i * 2 + 1]; p.setXYZ(i, Math.sin(u * Math.PI * 0.9) * Math.sin((v * 0.85 + 0.12) * Math.PI) * belly + Math.sin(this.wind.time * 9 + u * 7) * 0.03, 2.05 + v * 5, -u * (3 - v * 2.55)); } p.needsUpdate = true; this.sail.geometry.computeVertexNormals();
  }
  seat(out) { return out.set(0, 0.42, -0.75).applyQuaternion(this.root.quaternion).add(this.pos); }
}
