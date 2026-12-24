// Trees and rocks for each region, plus a carpet of grass that follows the player.
import * as THREE from '../vendor/three.module.min.js';
import { HALF, PLACES, REGIONS, SPIRE } from './config.js';
import { fbm, noise, randomStream } from './noise.js';
import { regionAt } from './terrain.js';
import { Sculptor } from './sculptor.js';
import { foliage, solid } from './materials.js';

const BARK = '#7b5640';
const TREES = {
  round: () => new Sculptor().post(BARK, 0.45, 0.28, 4, [0, 0, 0], 5).ball('#5f9b45', 2.6, [0, 5.4, 0], [1, 0.9, 1]).ball('#79b450', 1.8, [1.3, 6.6, 0.5]).ball('#4f8a40', 1.6, [-1.5, 5, 0.7]),
  gold: () => new Sculptor().post('#e9dcc4', 0.32, 0.2, 5, [0, 0, 0], 5).ball('#eda72e', 2, [0, 6.4, 0], [1, 1.5, 1]).ball('#f7c54b', 1.4, [0.7, 8.6, 0.3], [1, 1.3, 1]).ball('#d9822b', 1.3, [-0.9, 5, 0.4]),
  reed: () => { const s = new Sculptor(); for (let i = 0; i < 6; i++) { const a = i * 1.05, r = 0.5 + i * 0.1; s.beam('#b8a06a', [Math.sin(a) * r, 0, Math.cos(a) * r], [Math.sin(a) * r * 2.4, 3 + i * 0.35, Math.cos(a) * r * 2.4], 0.09, 0.04, 4).ball('#f3d9d2', 0.35, [Math.sin(a) * r * 2.4, 3.2 + i * 0.35, Math.cos(a) * r * 2.4], [0.8, 2, 0.8], 0); } return s; },
  spike: () => new Sculptor().post('#a64a33', 2.3, 1.4, 5, [0, -1, 0], 6).post('#c96a45', 1.7, 1.2, 4, [0.3, 4, 0.1], 6).post('#e39a63', 1.9, 0.8, 1.6, [0.3, 8, 0.1], 6).ball('#6f8f4a', 0.8, [2, 0.4, 1]),
  pine: () => new Sculptor().post(BARK, 0.4, 0.25, 2.4, [0, 0, 0], 5).post('#3f6f63', 2.7, 0.5, 3.6, [0, 1.8, 0], 7).post('#dfeaf2', 2.1, 0.3, 3.2, [0, 4.2, 0], 7).post('#4a7d6e', 1.6, 0.1, 3.2, [0, 6, 0], 7).post('#f6fafd', 0.9, 0, 1.8, [0, 7.8, 0], 7),
  cap: () => new Sculptor().post('#d8cdb7', 0.7, 0.4, 7, [0, 0, 0], 6).post('#2f8577', 4.1, 1.5, 2, [0, 6.4, 0], 9).post('#55b39a', 1.5, 0.2, 0.9, [0, 8.4, 0], 9).post('#d8cdb7', 0.3, 0.2, 3, [1.8, 0, 1], 5).post('#a46fc4', 1.7, 0.4, 1, [1.8, 2.8, 1], 7),
  rock: () => new Sculptor().ball('#a59b92', 1.6, [0, 0.4, 0], [1.2, 0.8, 1], 0).ball('#8b827d', 1, [1.5, 0.1, 0.6], 1, 0),
};

export class Vegetation {
  constructor(scene, terrain, colliders) {
    this.terrain = terrain; this.dummy = new THREE.Object3D(); this.color = new THREE.Color();
    this.plantTrees(scene, colliders); this.sowGrass(scene);
  }
  plantTrees(scene, colliders) {
    const rand = randomStream(77), spots = Object.fromEntries(Object.keys(TREES).map((k) => [k, []])), n = new THREE.Vector3();
    for (let tries = 0; tries < 21000; tries++) {
      const x = (rand() * 2 - 1) * (HALF - 120), z = (rand() * 2 - 1) * (HALF - 120), h = this.terrain.heightAt(x, z), place = regionAt(x, z) ?? SPIRE, pick = rand();
      if (h < 2.6 || PLACES.some((p) => Math.hypot(p.x - x, p.z - z) < (p.id === 'landing' ? 78 : 60)) || this.terrain.onRoad(x + 4, z) || this.terrain.onRoad(x - 4, z) || this.terrain.onRoad(x, z + 4) || this.terrain.onRoad(x, z - 4)) continue;
      const grove = fbm(x / 95 + 20, z / 95, 2), dense = { mossmere: 0.4, saltglass: 0.62, amberfold: 0.54, cinder: 0.52 }[place.id] ?? 0.5;
      if (this.terrain.normalAt(x, z, n).y < 0.8) { if (pick < 0.12) spots.rock.push([x, h, z, 1 + rand() * 2]); continue; }
      if (pick < 0.05) spots.rock.push([x, h, z, 0.5 + rand() * 1.4]);
      else if (grove > dense) spots[place.tree].push([x, h, z, 0.8 + rand() * 0.75]);
    }
    for (const [kind, list] of Object.entries(spots)) {
      const still = kind === 'rock' || kind === 'spike', mesh = new THREE.InstancedMesh(TREES[kind]().geometry(), still ? solid : foliage, list.length);
      list.forEach(([x, h, z, s], i) => {
        this.dummy.position.set(x, h - 0.2, z); this.dummy.rotation.set(0, rand() * 6.28, 0); this.dummy.scale.set(s, s * (0.9 + rand() * 0.3), s); this.dummy.updateMatrix(); mesh.setMatrixAt(i, this.dummy.matrix);
        mesh.setColorAt(i, this.color.setHSL(0, 0, 0.82 + rand() * 0.18));
        if (kind !== 'reed') colliders.add(x, z, (kind === 'rock' ? 1.5 : kind === 'spike' ? 1.9 : 0.55) * s);
      });
      mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; scene.add(mesh);
    }
  }
  sowGrass(scene) {
    this.span = 116; this.count = 15000; const rand = randomStream(5), tuft = new THREE.BufferGeometry(), v = [], c = [];
    for (let i = 0; i < 4; i++) { const a = i * 1.7, x = Math.sin(a) * 0.16, z = Math.cos(a) * 0.16, h = 0.55 + (i % 3) * 0.17; v.push(x - Math.cos(a) * 0.07, 0, z + Math.sin(a) * 0.07, x + Math.cos(a) * 0.07, 0, z - Math.sin(a) * 0.07, x * 2.6, h, z * 2.6); c.push(0.72, 0.72, 0.72, 0.72, 0.72, 0.72, 1.25, 1.22, 1.05); }
    tuft.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); tuft.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    tuft.setAttribute('normal', new THREE.Float32BufferAttribute(v.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    const mat = foliage.clone(); mat.flatShading = false; mat.side = THREE.DoubleSide; mat.onBeforeCompile = (s) => { foliage.onBeforeCompile(s); s.vertexShader = s.vertexShader.replace('*(.25+gust);', '*(.25+gust)*45.;'); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); }; mat.customProgramCacheKey = () => 'grass';
    this.grass = new THREE.InstancedMesh(tuft, mat, this.count); this.grass.frustumCulled = false; this.grass.receiveShadow = true;
    this.seeds = Array.from({ length: this.count }, () => ({ x: rand() * this.span, z: rand() * this.span, s: 0.7 + rand() * 0.8, at: null }));
    this.grass.setColorAt(0, this.color); scene.add(this.grass);
  }
  /** Re-plants only the tufts that wrapped round to the far side of the moving square. */
  update(focus) {
    const S = this.span; let changed = false;
    for (let i = 0; i < this.count; i++) {
      const t = this.seeds[i], x = t.x + Math.round((focus.x - t.x) / S) * S, z = t.z + Math.round((focus.z - t.z) / S) * S;
      if (t.at !== null && t.at === x && t.zed === z) continue;
      t.at = x; t.zed = z; changed = true;
      const h = this.terrain.heightAt(x, z), up = this.terrain.normalAt(x, z).y, patch = noise(x / 11, z / 11);
      const bare = h < 2.7 || up < 0.82 || this.terrain.onRoad(x, z) > 0.3 || patch < (Math.hypot(x - REGIONS[1].x, z - REGIONS[1].z) < 250 ? 0.8 : 0.22);
      this.dummy.position.set(x, h - 0.03, z); this.dummy.rotation.y = t.s * 40; this.dummy.scale.setScalar(bare ? 0 : t.s * (0.5 + patch * 0.6)); this.dummy.updateMatrix(); this.grass.setMatrixAt(i, this.dummy.matrix);
      this.terrain.colorAt(x, z, h, up, this.color); this.grass.setColorAt(i, this.color.multiplyScalar(1.12 + patch * 0.2));
    }
    if (changed) { this.grass.instanceMatrix.needsUpdate = true; this.grass.instanceColor.needsUpdate = true; }
  }
}
