// The five giant wind instruments and the Great Carillon: tall silhouettes you can steer by from anywhere.
import * as THREE from '../vendor/three.module.min.js';
import { REGIONS, SPIRE } from './config.js';
import { Sculptor } from './sculptor.js';
import { glow, solid, cloth } from './materials.js';

const STONE = '#d9cdb8', DARK = '#6d5a57', WOOD = '#8a5a3c', BRASS = '#d9a441';

function part(group, mesh, at) { mesh.position.set(...at); group.add(mesh); return mesh; }

function buildPetalMill(group, color) {
  const s = new Sculptor();
  s.post(STONE, 17, 15, 4, [0, 0, 0], 10).post('#f3e3c3', 12, 7.5, 46, [0, 4, 0], 10).post(DARK, 9.6, 9.6, 1.6, [0, 48, 0], 10).post('#c4553d', 9.4, 0.4, 15, [0, 49.5, 0], 10);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; s.box(WOOD, [3, 5, 0.6], [Math.sin(a) * 9.7, 22 + i * 3, Math.cos(a) * 9.7], [0, a, 0]); }
  s.box(WOOD, [4.4, 7, 1], [0, 7.5, 12], [-0.09, 0, 0]).beam(BRASS, [0, 46, 4], [0, 46, 14], 1.8, 1.4);
  group.add(s.mesh());
  const petals = new Sculptor(); petals.ball(BRASS, 3.2, [0, 0, 0.6]);
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, sh = new THREE.Shape(); sh.moveTo(-1, 3); sh.quadraticCurveTo(-8.5, 22, 0, 35); sh.quadraticCurveTo(7, 20, 1, 3);
    petals.add(new THREE.ExtrudeGeometry(sh, { depth: 0.35, bevelEnabled: false, curveSegments: 6 }).rotateY(0.3), i % 2 ? color : '#fff0cc', [0, 0, 0], [0, 0, a]).beam(WOOD, [0, 0, 0], [-Math.sin(a) * 33, Math.cos(a) * 33, 0], 0.45, 0.2);
  }
  const wheel = part(group, petals.mesh(), [0, 46, 14.5]);
  return (dt, power) => { wheel.rotation.z += dt * power * 0.7; };
}

function buildTideHarp(group, color) {
  const s = new Sculptor(), left = [], right = [];
  for (let i = 0; i <= 14; i++) { const t = i / 14; left.push([-20 - Math.sin(t * 2.5) * 20, t * 88, 0]); right.push([20 + Math.sin(t * 2.7) * 11, t * 66, 0]); }
  for (let i = 0; i < 14; i++) { s.beam('#f4ece0', left[i], left[i + 1], 5.2 - i * 0.31, 4.9 - i * 0.31, 8); s.beam('#f4ece0', right[i], right[i + 1], 4.6 - i * 0.28, 4.3 - i * 0.28, 8); }
  for (const p of [left, right]) for (const i of [3, 7, 11]) s.ball(BRASS, 5.4 - i * 0.28, p[i], [1, 0.35, 1]);
  s.post(STONE, 34, 30, 3, [0, -0.5, 0], 14).post('#c7b8a4', 27, 26, 1.2, [0, 2.5, 0], 14);
  group.add(s.mesh());
  const strings = [];
  for (let i = 1; i < 11; i++) {
    const a = left[Math.min(13, i + 3)], b = right[Math.max(1, i)], k = new Sculptor().beam('#ffffff', a, [b[0], Math.max(4, b[1] - 34 + i * 2.4), 0], 0.28, 0.28, 4);
    const m = new THREE.Mesh(k.geometry(), glow(color)); group.add(m); strings.push(m);
  }
  return (dt, power, time) => strings.forEach((m, i) => { m.position.z = Math.sin(time * (9 + i)) * 0.35 * power; m.material.color.set(power > 0.5 ? color : '#9fb0b4'); });
}

function buildEmberGong(group, color) {
  const s = new Sculptor();
  for (const x of [-27, 27]) for (let i = 0; i < 7; i++) s.box(i % 2 ? '#b1492f' : '#8e3a2c', [15 - i * 1.1, 9.4, 15 - i * 1.1], [x * (1 - i * 0.012), 4.4 + i * 9, 0], [0, i * 0.1, 0]);
  s.box('#7a2f28', [78, 6, 13], [0, 67, 0]).box('#c8593a', [90, 3, 17], [0, 71.5, 0]).box(BRASS, [30, 2, 10], [0, 74, 0]).add(new THREE.ConeGeometry(7, 13, 4), '#7a2f28', [0, 81, 0]);
  for (const x of [-41, 41]) s.add(new THREE.ConeGeometry(4, 10, 4), BRASS, [x, 77, 0]);
  group.add(s.mesh());
  const g = new Sculptor(); g.add(new THREE.CylinderGeometry(17.5, 17.5, 1.6, 32), BRASS, [0, -30, 0], [Math.PI / 2, 0, 0]).ring('#8d5a24', 17.5, 1.3, [0, -30, 0]).ring('#8d5a24', 10, 0.5, [0, -30, 1]).ball('#f7d27a', 5.4, [0, -30, 0.8], [1, 1, 0.4], 2);
  for (const x of [-10, 10]) g.beam(DARK, [x, -15, 0], [x, 0, 0], 0.5);
  const gong = part(group, g.mesh(), [0, 64, 0]), halo = part(group, new THREE.Mesh(new THREE.RingGeometry(18.5, 20, 48), glow(color, 0.8)), [0, 34, 0]);
  return (dt, power, time) => { gong.rotation.x = Math.sin(time * 1.5) * 0.2 * power; halo.visible = power > 0.4; const k = 1 + (time * 0.5 % 1) * 0.6; halo.scale.setScalar(k); halo.material.opacity = 0.7 * (1.6 - k); };
}

function buildFrostPipes(group, color) {
  const s = new Sculptor(), mouths = [], tall = [30, 52, 74, 96, 82, 60, 42, 24];
  s.post('#a9b7cc', 30, 25, 6, [0, 0, 0], 8).post('#dfe8f4', 24, 23, 2, [0, 6, 0], 8);
  tall.forEach((h, i) => {
    const x = (i - 3.5) * 6.3, z = -Math.cos((i - 3.5) * 0.4) * 7 + 3, r = 2.9;
    s.post(i % 2 ? '#c9d6ea' : '#eaf1fb', r * 0.7, r, 8, [x, 7, z], 10).post(i % 2 ? '#8fa5cc' : '#b4c6e6', r, r, h - 8, [x, 15, z], 10).ring(BRASS, r + 0.2, 0.45, [x, h + 7, z], [Math.PI / 2, 0, 0], Math.PI * 2, 12).box(DARK, [2.6, 2.6, 0.6], [x, 18, z + r]);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 2.6, 16, 8, 1, true), glow(color, 0.4)); m.position.set(x, h + 15, z); group.add(m); mouths.push(m);
  });
  group.add(s.mesh());
  return (dt, power, time) => mouths.forEach((m, i) => { const beat = Math.max(0, Math.sin(time * 1.8 + i * 1.3)); m.visible = power > 0.3; m.scale.set(1, 0.3 + beat, 1); });
}

function buildMoonHorn(group, color) {
  // A colossal spiral shell: tube grows along a coil and opens towards the sky.
  const s = new Sculptor(), spine = []; let last = null;
  for (let i = 0; i <= 44; i++) { const t = i / 44, a = t * Math.PI * 4, r = 3 + t * 21; spine.push([[Math.cos(a) * r, 32 + Math.sin(a) * r, t * 9 - 4], 1 + t * t * 9]); }
  spine.forEach(([p, r], i) => { if (last) s.beam(i % 4 < 2 ? '#efe0f4' : '#b79ad0', last[0], p, last[1], r, 10); last = [p, r]; });
  const [tip] = spine[44], bell = new THREE.CylinderGeometry(18, 9.6, 26, 18, 3, true);
  s.add(bell, '#d9c2ea', [tip[0] + 3, tip[1] + 12, tip[2]], [0, 0, -0.25]).add(new THREE.TorusGeometry(18, 1.3, 6, 30).rotateX(Math.PI / 2), BRASS, [tip[0] + 6.2, tip[1] + 24.6, tip[2]], [0, 0, -0.25]);
  s.post(STONE, 22, 18, 5, [0, 0, 0], 9).post(DARK, 6, 4, 11, [-9, 4, 0], 7).post(DARK, 6, 4, 11, [10, 4, 0], 7);
  const mat = solid.clone(); mat.side = THREE.DoubleSide; mat.onBeforeCompile = solid.onBeforeCompile; mat.customProgramCacheKey = () => 'horn'; group.add(s.mesh(mat));
  const light = part(group, new THREE.Mesh(new THREE.SphereGeometry(7, 16, 12), glow(color)), [tip[0] + 6, tip[1] + 27, tip[2]]);
  return (dt, power, time) => { light.visible = power > 0.1; light.position.y = tip[1] + 29 + Math.sin(time) * 2.5; };
}

function buildCarillon(group) {
  const s = new Sculptor(), bells = [];
  s.post(STONE, 26, 24, 3, [0, -1, 0], 12);
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; s.beam('#efe6d6', [Math.sin(a) * 19, 1, Math.cos(a) * 19], [Math.sin(a) * 9, 46, Math.cos(a) * 9], 2.2, 1.3).ball(BRASS, 1.7, [Math.sin(a) * 9, 46, Math.cos(a) * 9]); }
  s.ring(BRASS, 9.4, 1.2, [0, 46, 0], [Math.PI / 2, 0, 0]).ring('#efe6d6', 15, 0.9, [0, 21, 0], [Math.PI / 2, 0, 0]).beam('#efe6d6', [0, 46, 0], [0, 74, 0], 1.6, 0.3).ring(BRASS, 13, 0.9, [0, 62, 0]);
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; s.beam(DARK, [Math.sin(a) * 9, 45, Math.cos(a) * 9], [0, 45, 0], 0.6); }
  group.add(s.mesh());
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 0.4, r = 3.2 - i * 0.3, prof = [[0, 0], [0.45, -0.1], [0.6, -0.9], [0.72, -1.6], [1.05, -2.1]].map(([x, y]) => new THREE.Vector2(x * r, y * r));
    const g = new Sculptor().add(new THREE.LatheGeometry(prof, 12), REGIONS[i].color).beam(DARK, [0, 0, 0], [0, 8 + i, 0], 0.2), m = cloth.clone();
    bells.push(part(group, g.mesh(m), [Math.sin(a) * 6.4, 36 - i, Math.cos(a) * 6.4]));
  }
  return (dt, power, time) => bells.forEach((b, i) => { b.rotation.x = Math.sin(time * 2.6 + i) * 0.45 * power; });
}

const BUILDERS = { amberfold: [buildPetalMill, -1.0], saltglass: [buildTideHarp, -0.75], cinder: [buildEmberGong, -0.6], palefell: [buildFrostPipes, 0], mossmere: [buildMoonHorn, 0.8], spire: [buildCarillon, 0] };

export class Landmarks {
  constructor(scene) {
    this.list = [...REGIONS, SPIRE].map((place) => {
      const group = new THREE.Group(), [build, turn] = BUILDERS[place.id];
      group.position.set(place.x, place.y, place.z); group.rotation.y = turn; scene.add(group);
      const beacon = new THREE.Mesh(new THREE.CylinderGeometry(3, 6, 420, 12, 1, true).translate(0, 210, 0), glow(place.color, 0.16));
      beacon.position.copy(group.position); scene.add(beacon);
      return { place, group, beacon, animate: build(group, place.color), power: 0, awake: false };
    });
  }
  byId(id) { return this.list.find((l) => l.place.id === id); }
  addColliders(colliders) { const size = { amberfold: 13, saltglass: 0, cinder: 0, palefell: 27, mossmere: 18, spire: 0 }; for (const { place } of this.list) if (size[place.id]) colliders.add(place.x, place.z, size[place.id]); }
  update(dt, time) { for (const l of this.list) { l.power += ((l.awake ? 1 : 0.04) - l.power) * Math.min(1, dt * 0.7); l.animate(dt, l.power, time); l.beacon.visible = l.awake; } }
}
