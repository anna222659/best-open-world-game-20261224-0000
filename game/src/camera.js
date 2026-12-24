// Follow camera: mouse orbit, look-ahead at speed, wider lens when fast, never under the ground.
import * as THREE from '../vendor/three.module.min.js';
import { angleTo, clamp, lerp } from './noise.js';

export class FollowCamera {
  constructor(terrain) { this.terrain = terrain; this.lens = new THREE.PerspectiveCamera(58, 1, 0.3, 6000); this.yaw = Math.PI; this.pitch = 0.2; this.reach = 6.5; this.aim = new THREE.Vector3(); this.idle = 0; this.zoom = 1; }
  look(dx, dy, wheel) { if (dx || dy) this.idle = 0; this.yaw -= dx * 0.0026; this.pitch = clamp(this.pitch + dy * 0.0021, -0.45, 1.25); this.zoom = clamp(this.zoom * (1 + wheel * 0.0008), 0.6, 1.8); }
  update(dt, subject, mode, heading, snap = false) {
    this.idle += dt; const speed = Math.hypot(subject.vel.x, subject.vel.z), k = snap ? 1 : Math.min(1, dt * 9), far = (mode === 'cart' ? 10.5 + speed * 0.1 : mode === 'glide' ? 9.5 : 6.2) * this.zoom;
    if (mode !== 'foot' && this.idle > 1.2 && speed > 3) this.yaw += angleTo(this.yaw, heading) * Math.min(1, dt * 1.9);
    this.reach = lerp(this.reach, far, snap ? 1 : Math.min(1, dt * 3)); const height = mode === 'cart' ? 2.9 : 2; this.aim.lerp(new THREE.Vector3(subject.pos.x + subject.vel.x * 0.09, subject.pos.y + height, subject.pos.z + subject.vel.z * 0.09), snap ? 1 : Math.min(1, k * 1.6));
    const c = Math.cos(this.pitch), p = this.lens.position.set(this.aim.x - Math.sin(this.yaw) * c * this.reach, this.aim.y + Math.sin(this.pitch) * this.reach, this.aim.z - Math.cos(this.yaw) * c * this.reach);
    p.y = Math.max(p.y, this.terrain.heightAt(p.x, p.z) + 0.7, 0.6); const target = 58 + clamp(speed - 8, 0, 25) * 0.7; this.lens.fov = lerp(this.lens.fov, target, snap ? 1 : Math.min(1, dt * 2)); this.lens.updateProjectionMatrix(); this.lens.lookAt(this.aim.x, this.aim.y + 0.5, this.aim.z);
  }
}
