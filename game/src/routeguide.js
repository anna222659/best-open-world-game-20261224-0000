// Draws the chosen route in the world as a trail of petals, and keeps it fresh as you stray.
import * as THREE from '../vendor/three.module.min.js';
import { routeLength, walkRoute } from './roads.js';
import { glow } from './materials.js';

export class RouteGuide {
  constructor(game) { this.game = game; this.pin = null; this.route = []; this.clock = 0; this.o = new THREE.Object3D(); const sh = new THREE.Shape(); sh.moveTo(0, -0.7); sh.quadraticCurveTo(0.55, 0, 0, 0.8); sh.quadraticCurveTo(-0.55, 0, 0, -0.7); this.petals = new THREE.InstancedMesh(new THREE.ShapeGeometry(sh, 4).rotateX(-Math.PI / 2), glow('#ffb03a'), 70); this.petals.frustumCulled = false; game.scene.add(this.petals); }
  get goal() { const q = this.game.quests, t = q.active; if (this.pin) return this.pin; if (t?.started && t.target) return t.target; if (q.won) return null; if (q.count === 5) return this.game.wind.vents[6]; return { x: q.tracked.x, z: q.tracked.z + 34 }; }
  refresh() { const g = this.goal, f = this.game.focus; this.route = g ? this.game.roads.findRoute(f, g) : []; this.length = routeLength(this.route); this.clock = 1.5; this.trail = walkRoute(this.route, 5, 70); }
  update(dt, time) {
    if (this.pin && Math.hypot(this.pin.x - this.game.focus.x, this.pin.z - this.game.focus.z) < 14) { this.pin = null; this.game.hud.toast('You reached your marker.'); this.clock = 0; } if ((this.clock -= dt) <= 0) this.refresh();
    const f = this.game.focus; for (let i = 0; i < 70; i++) { const p = this.trail[i], n = this.trail[i + 1] ?? p, near = p && Math.hypot(p.x - f.x, p.z - f.z) > 5; if (near) { this.o.position.set(p.x, Math.max(0, this.game.terrain.heightAt(p.x, p.z)) + 0.45 + Math.sin(time * 3 - i * 0.6) * 0.2, p.z); this.o.rotation.set(0, Math.atan2(n.x - p.x, n.z - p.z), Math.sin(time * 2 + i) * 0.3); } this.o.scale.setScalar(near ? 1 - i / 110 : 0); this.o.updateMatrix(); this.petals.setMatrixAt(i, this.o.matrix); } this.petals.instanceMatrix.needsUpdate = true;
  }
}
