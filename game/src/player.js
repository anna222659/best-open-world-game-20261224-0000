// The wayfarer on foot and in the air: running, jumping, sliding, swimming and gliding on updrafts.
import * as THREE from '../vendor/three.module.min.js';
import { GLIDE, GRAVITY, HALF, JUMP, RUN, WALK } from './config.js';
import { angleTo, clamp } from './noise.js';
import { Figure } from './figure.js';

export class Player {
  constructor(scene, terrain, wind, colliders) {
    Object.assign(this, { terrain, wind, colliders }); this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3(); this.yaw = Math.PI; this.stamina = 1; this.feathers = 0; this.grounded = true; this.gliding = false; this.riding = false;
    this.figure = new Figure({ glider: true }); scene.add(this.figure.root, this.figure.scarf); this.normal = new THREE.Vector3(); this.breeze = new THREE.Vector3(); this.events = [];
  }
  place(x, z, lift = 0) { this.pos.set(x, this.terrain.heightAt(x, z) + lift, z); this.vel.set(0, 0, 0); this.gliding = lift > 0; this.grounded = !lift; }
  get speed() { return Math.hypot(this.vel.x, this.vel.z); }
  update(dt, input, cameraYaw) {
    const ix = input.axisX, iy = input.axisY, moving = ix || iy, want = cameraYaw + Math.atan2(-ix, iy), running = moving && input.run && this.stamina > 0.02 && this.grounded;
    this.stamina = clamp(this.stamina + dt * (running ? -0.11 / (1 + this.feathers * 0.05) : 0.22));
    if (this.gliding) this.glide(dt, moving, want); else this.walk(dt, moving, want, running ? RUN : WALK);
    if (input.pressed('jump')) { if (this.grounded) { this.vel.y = JUMP; this.grounded = false; this.events.push('jump'); } else { this.gliding = !this.gliding; this.events.push('cape'); } }
    this.pos.addScaledVector(this.vel, dt); this.pos.x = clamp(this.pos.x, 40 - HALF, HALF - 40); this.pos.z = clamp(this.pos.z, 40 - HALF, HALF - 40);
    if (this.pos.y < this.terrain.heightAt(this.pos.x, this.pos.z) + 25) this.colliders.resolve(this.pos, 0.4);
    this.land(dt); this.draw(dt);
  }
  walk(dt, moving, want, top) {
    if (this.swimming) top = 3.4; const k = Math.min(1, dt * (this.grounded ? 9 : 2)), tx = moving ? Math.sin(want) * top : 0, tz = moving ? Math.cos(want) * top : 0;
    if (moving) this.yaw += angleTo(this.yaw, want) * Math.min(1, dt * 11);
    this.vel.x += (tx - this.vel.x) * k; this.vel.z += (tz - this.vel.z) * k; this.vel.y -= GRAVITY * dt;
    this.terrain.normalAt(this.pos.x, this.pos.z, this.normal, 2);
    if (this.grounded && this.normal.y < 0.66 && !this.swimming) { const push = (0.66 - this.normal.y) * 150 * dt; this.vel.x += this.normal.x * push; this.vel.z += this.normal.z * push; }
  }
  glide(dt, moving, want) {
    if (moving) this.yaw += angleTo(this.yaw, want) * Math.min(1, dt * 2.4);
    const lift = this.wind.liftAt(this.pos), tail = this.wind.strengthAt(this.pos.x, this.pos.z) * 4, speed = (moving ? GLIDE.speed : 9) * (lift ? 0.55 : 1), k = Math.min(1, dt * 2.5);
    this.vel.x += (Math.sin(this.yaw) * speed + this.wind.dir.x * tail - this.vel.x) * k; this.vel.z += (Math.cos(this.yaw) * speed + this.wind.dir.z * tail - this.vel.z) * k;
    this.vel.y += ((lift || -GLIDE.sink / (1 + this.feathers * 0.025)) - this.vel.y) * Math.min(1, dt * 3);
  }
  land(dt) {
    const h = this.terrain.heightAt(this.pos.x, this.pos.z), floor = Math.max(h, -1.05); this.swimming = h < -1.05 && this.pos.y < -0.6;
    if (this.pos.y <= floor || (this.grounded && this.vel.y <= 0 && this.pos.y - floor < 0.55)) { if (!this.grounded) this.events.push('land'); this.pos.y = floor; this.vel.y = Math.max(0, Math.min(this.vel.y, 0)); this.grounded = true; this.gliding = false; } else this.grounded = false;
  }
  draw(dt) {
    const r = this.figure.root; r.position.copy(this.pos); r.rotation.y = this.yaw; r.visible = this.figure.scarf.visible = true; this.breeze.copy(this.wind.dir).multiplyScalar(2 + this.wind.strengthAt(this.pos.x, this.pos.z) * 5).addScaledVector(this.vel, -0.15);
    this.figure.animate(dt, this.riding ? 'sit' : this.gliding ? 'glide' : this.grounded ? 'walk' : 'air', this.speed, this.breeze, this.wind.time);
  }
}
