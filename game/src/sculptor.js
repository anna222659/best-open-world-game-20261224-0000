// Builds props from simple solids: collects coloured pieces and bakes them into one flat-shaded mesh.
import * as THREE from '../vendor/three.module.min.js';
import { solid } from './materials.js';

const dummy = new THREE.Object3D();
export class Sculptor {
  constructor() { this.pieces = []; }
  add(geometry, color, [x, y, z] = [0, 0, 0], [rx, ry, rz] = [0, 0, 0], scale = 1) {
    dummy.position.set(x, y, z); dummy.rotation.set(rx, ry, rz);
    if (Array.isArray(scale)) dummy.scale.set(...scale); else dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    this.pieces.push([g.applyMatrix4(dummy.matrix), new THREE.Color(color)]);
    return this;
  }
  box(color, size, at, turn) { return this.add(new THREE.BoxGeometry(...size), color, at, turn); }
  /** Tapered column: bottom radius, top radius, height; `at` is the centre of its base. */
  post(color, r0, r1, h, at, sides = 8, turn) { return this.add(new THREE.CylinderGeometry(r1, r0, h, sides).translate(0, h / 2, 0), color, at, turn); }
  ball(color, r, at, scale = 1, detail = 1) { return this.add(new THREE.IcosahedronGeometry(r, detail), color, at, [0, 0, 0], scale); }
  ring(color, r, tube, at, turn, arc = Math.PI * 2, segments = 28) { return this.add(new THREE.TorusGeometry(r, tube, 6, segments, arc), color, at, turn); }
  /** Round beam between two points. */
  beam(color, a, b, r0, r1 = r0, sides = 6) {
    const from = new THREE.Vector3(...a), way = new THREE.Vector3(...b).sub(from), len = way.length();
    const g = new THREE.CylinderGeometry(r1, r0, len, sides).translate(0, len / 2, 0);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.normalize())).translate(...a);
    return this.add(g, color);
  }
  geometry() {
    const count = this.pieces.reduce((s, [g]) => s + g.attributes.position.count, 0), out = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), col = new Float32Array(count * 3);
    let at = 0;
    for (const [g, c] of this.pieces) {
      pos.set(g.attributes.position.array, at * 3); nor.set(g.attributes.normal.array, at * 3);
      for (let i = 0; i < g.attributes.position.count; i++) col.set([c.r, c.g, c.b], (at + i) * 3);
      at += g.attributes.position.count;
    }
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return out;
  }
  mesh(material = solid) { const m = new THREE.Mesh(this.geometry(), material); m.castShadow = m.receiveShadow = true; return m; }
}
