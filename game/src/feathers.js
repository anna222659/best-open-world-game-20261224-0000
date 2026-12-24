// Thirty sky-feathers hidden off the roads: each one found lengthens glides and sprints.
import * as THREE from '../vendor/three.module.min.js';
import { FEATHERS, PLACES } from './config.js';
import { randomStream } from './noise.js';
import { glow } from './materials.js';

export class Feathers {
  constructor(game) {
    this.game = game; const rand = randomStream(404), sh = new THREE.Shape(); sh.moveTo(0, -1); sh.quadraticCurveTo(0.6, 0.2, 0, 1.2); sh.quadraticCurveTo(-0.6, 0.2, 0, -1); const g = new THREE.ShapeGeometry(sh, 6); this.list = [];
    while (this.list.length < FEATHERS) { const x = (rand() - 0.5) * 1650, z = (rand() - 0.5) * 1650, h = game.terrain.heightAt(x, z); if (h < 4 || game.terrain.onRoad(x, z) || game.terrain.normalAt(x, z).y < 0.8 || PLACES.some((p) => Math.hypot(p.x - x, p.z - z) < 85) || this.list.some((f) => Math.hypot(f.x - x, f.z - z) < 130)) continue; const mesh = new THREE.Mesh(g, glow('#fff3b0')); mesh.position.set(x, h + 2, z); mesh.add(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.5, 26, 6, 1, true).translate(0, 13, 0), glow('#ffe08a', 0.3))); game.scene.add(mesh); this.list.push({ x, z, mesh, found: false }); }
  }
  take(i) { const f = this.list[i]; f.found = true; f.mesh.visible = false; this.game.player.feathers++; }
  update(time) { this.list.forEach((f, i) => { if (f.found) return; f.mesh.rotation.y = time * 1.5 + i; if (this.game.focus.distanceTo(f.mesh.position) < 4) { this.take(i); this.game.audio.chime(5); this.game.hud.toast(`Sky-feather ${this.game.player.feathers} of ${FEATHERS}. You glide a little longer.`); this.game.save(); } }); }
}
