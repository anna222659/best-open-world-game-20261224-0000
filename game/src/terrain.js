// The island's ground: height field, slope, ground colour and the mesh the player walks on.
import * as THREE from '../vendor/three.module.min.js';
import { HALF, CELL, GRID, PLACES, REGIONS, HOME, SPIRE } from './config.js';
import { clamp, fbm, lerp, noise, smooth } from './noise.js';
import { stylize } from './materials.js';

const tint = (hex) => new THREE.Color(hex);
const INKS = PLACES.map((p) => ({ low: tint(p.low), high: tint(p.high), rock: tint(p.rock) }));
const SAND = tint('#e8d29b'), SNOW = tint('#f7faff'), DEEP = tint('#3c7f86');
const weights = new Float32Array(PLACES.length);

/** How strongly each region shapes a spot; soft borders, ragged with noise. */
function blendRegions(x, z) {
  const wx = x + (noise(x / 90, z / 90) - 0.5) * 120, wz = z + (noise(x / 90 + 40, z / 90) - 0.5) * 120;
  let total = 0;
  PLACES.forEach((p, i) => { const d2 = (wx - p.x) ** 2 + (wz - p.z) ** 2; weights[i] = Math.exp(-d2 / 42000) + 1e-9; total += weights[i]; });
  for (let i = 0; i < weights.length; i++) weights[i] /= total;
  return weights;
}

/** Raw land shape before roads are cut in: rolling, flat, terraced, alpine or wooded by region. */
function shapeLand(x, z) {
  const w = blendRegions(x, z), broad = fbm(x / 230 + 3, z / 230 + 8, 4), fine = fbm(x / 60, z / 60, 3);
  const ridge = 1 - Math.abs(fbm(x / 170 + 50, z / 170, 4) * 2 - 1);
  const steps = broad * 9, terrace = (Math.floor(steps) + smooth(0.55, 0.95, steps % 1)) * 13;
  let h = w[0] * (8 + broad * 44 + fine * 5) + w[1] * (4 + fine * 1.6) + w[2] * (terrace - 16)
    + w[3] * (24 + ridge ** 3 * 120 + fine * 10) + w[4] * (5 + broad * 40 + fine * 9) + w[5] * (5 + broad * 18) + w[6] * (12 + broad * 34 + fine * 5);
  const lake = Math.hypot(x + 345, (z - 40) * 0.8) + fine * 40;
  h = lerp(-9, h, smooth(80, 165, lake));
  const d = Math.hypot(x - SPIRE.x, z - SPIRE.z), rough = fbm(Math.atan2(z - SPIRE.z, x) * 3 + 9, d / 60, 3);
  h = lerp(h, SPIRE.top, smooth(168 + rough * 50, 58, d) ** 1.25);
  const shore = Math.hypot(x, z) + (fbm(x / 160 + 9, z / 160 + 4, 3) - 0.5) * 230;
  return lerp(h, -26, smooth(860, 1010, shore));
}

export class Terrain {
  constructor(roads) {
    this.heights = new Float32Array(GRID * GRID);
    for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) this.heights[j * GRID + i] = shapeLand(i * CELL - HALF, j * CELL - HALF);
    this.levelPads();
    this.roadMask = this.cutRoads(roads);
    this.mesh = this.buildMesh();
  }
  levelPads() {
    for (const p of PLACES) {
      if (p === SPIRE) continue;
      const y = Math.max(p === HOME ? 7 : 5, this.heightAt(p.x, p.z)), R = p === HOME ? 95 : 62;
      p.y = y;
      this.eachCell(p.x, p.z, R + 60, (k, d) => { this.heights[k] = lerp(y, this.heights[k], smooth(R - 12, R + 60, d)); });
    }
    SPIRE.y = SPIRE.top;
  }
  eachCell(x, z, r, fn) {
    const i0 = Math.max(0, Math.floor((x - r + HALF) / CELL)), i1 = Math.min(GRID - 1, Math.ceil((x + r + HALF) / CELL));
    const j0 = Math.max(0, Math.floor((z - r + HALF) / CELL)), j1 = Math.min(GRID - 1, Math.ceil((z + r + HALF) / CELL));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const d = Math.hypot(i * CELL - HALF - x, j * CELL - HALF - z);
      if (d < r) fn(j * GRID + i, d);
    }
  }
  /** Grades a gentle bed under every road; returns a mask canvas the ground shader and the map share. */
  cutRoads(roads) {
    const near = new Float32Array(GRID * GRID).fill(99), bed = new Float32Array(GRID * GRID);
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 2048;
    const g = canvas.getContext('2d'), s = 2048 / (HALF * 2);
    g.fillStyle = '#000'; g.fillRect(0, 0, 2048, 2048); g.lineCap = g.lineJoin = 'round';
    for (const line of roads.lines) {
      const pts = line.map((i) => roads.points[i]);
      let ys = pts.map((p) => Math.max(2.5, this.heightAt(p.x, p.z)));
      const ends = [ys[0], ys[ys.length - 1]];
      for (let pass = 0; pass < 30; pass++) ys = ys.map((y, i) => (i === 0 ? ends[0] : i === ys.length - 1 ? ends[1] : (ys[i - 1] + y * 2 + ys[i + 1]) / 4));
      pts.forEach((p, i) => this.eachCell(p.x, p.z, 30, (k, d) => { if (d < near[k]) { near[k] = d; bed[k] = ys[i]; } }));
      for (const [width, shade] of [[8.5, '#500'], [6, '#c00'], [4.4, '#f00']]) {
        g.strokeStyle = shade; g.lineWidth = width * s; g.globalCompositeOperation = 'lighten'; g.beginPath();
        pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo']((p.x + HALF) * s, (p.z + HALF) * s)); g.stroke();
      }
    }
    for (let k = 0; k < near.length; k++) if (near[k] < 30) this.heights[k] = lerp(bed[k], this.heights[k], smooth(8, 30, near[k]));
    this.roadPixels = g.getImageData(0, 0, 2048, 2048).data;
    return canvas;
  }
  onRoad(x, z) {
    const s = 2048 / (HALF * 2), i = Math.floor((x + HALF) * s), j = Math.floor((z + HALF) * s);
    return i < 0 || j < 0 || i > 2047 || j > 2047 ? 0 : this.roadPixels[(j * 2048 + i) * 4] / 255;
  }
  heightAt(x, z) {
    const u = clamp((x + HALF) / CELL, 0, GRID - 1.001), v = clamp((z + HALF) / CELL, 0, GRID - 1.001);
    const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * GRID + i, H = this.heights;
    // Same diagonal as the mesh, so feet and wheels never float or sink.
    return a + b < 1 ? H[k] + (H[k + 1] - H[k]) * a + (H[k + GRID] - H[k]) * b
      : H[k + GRID + 1] + (H[k + GRID] - H[k + GRID + 1]) * (1 - a) + (H[k + 1] - H[k + GRID + 1]) * (1 - b);
  }
  normalAt(x, z, out = new THREE.Vector3(), e = 3) {
    return out.set(this.heightAt(x - e, z) - this.heightAt(x + e, z), 2 * e, this.heightAt(x, z - e) - this.heightAt(x, z + e)).normalize();
  }
  colorAt(x, z, h, flat, out = new THREE.Color()) {
    const w = blendRegions(x, z), up = clamp(noise(x / 38, z / 38) * 0.75 + h / 260), rock = smooth(0.86, 0.68, flat);
    out.setRGB(0, 0, 0);
    for (let i = 0; i < w.length; i++) {
      const c = INKS[i], a = w[i];
      out.r += a * lerp(lerp(c.low.r, c.high.r, up), c.rock.r, rock); out.g += a * lerp(lerp(c.low.g, c.high.g, up), c.rock.g, rock); out.b += a * lerp(lerp(c.low.b, c.high.b, up), c.rock.b, rock);
    }
    out.lerp(SNOW, clamp(w[3] * 1.5) * smooth(34, 58, h + noise(x / 20, z / 20) * 18) * smooth(0.6, 0.8, flat));
    out.lerp(SAND, smooth(4.2, 1.8, h) * 0.85);
    return out.lerp(DEEP, smooth(0, -14, h));
  }
  buildMesh() {
    const n = GRID * GRID, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), nor = new Float32Array(n * 3), index = new Uint32Array((GRID - 1) ** 2 * 6);
    const c = new THREE.Color(), v = new THREE.Vector3();
    for (let j = 0, k = 0; j < GRID; j++) for (let i = 0; i < GRID; i++, k++) {
      const x = i * CELL - HALF, z = j * CELL - HALF, h = this.heights[k];
      pos.set([x, h, z], k * 3); this.normalAt(x, z, v, CELL); nor.set([v.x, v.y, v.z], k * 3);
      this.colorAt(x, z, h, v.y, c); col.set([c.r, c.g, c.b], k * 3);
    }
    for (let j = 0, q = 0; j < GRID - 1; j++) for (let i = 0; i < GRID - 1; i++) { const k = j * GRID + i; index.set([k, k + GRID, k + 1, k + 1, k + GRID, k + GRID + 1], q); q += 6; }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setIndex(new THREE.BufferAttribute(index, 1));
    const mask = new THREE.CanvasTexture(this.roadMask); mask.flipY = false; mask.anisotropy = 8;
    const mesh = new THREE.Mesh(geo, stylize(new THREE.MeshLambertMaterial({ vertexColors: true }), { ground: mask }));
    mesh.receiveShadow = true; mesh.castShadow = false;
    return mesh;
  }
}
export const regionAt = (x, z) => {
  let best = null, d = 330;
  for (const p of [...REGIONS, HOME]) { const e = Math.hypot(p.x - x, p.z - z); if (e < d) { d = e; best = p; } }
  return Math.hypot(x - SPIRE.x, z - SPIRE.z) < 230 ? SPIRE : best;
};
