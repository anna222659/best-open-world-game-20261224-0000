// Round obstacles (trunks, houses, instrument bases) in a coarse grid for quick push-out.
export class Colliders {
  constructor(size = 40) { this.size = size; this.cells = new Map(); }
  add(x, z, r) {
    const s = this.size;
    for (let i = Math.floor((x - r) / s); i <= Math.floor((x + r) / s); i++) for (let j = Math.floor((z - r) / s); j <= Math.floor((z + r) / s); j++) {
      const k = i * 9973 + j; if (!this.cells.has(k)) this.cells.set(k, []); this.cells.get(k).push({ x, z, r });
    }
  }
  /** Moves `p` out of anything within `radius`; returns true on contact. */
  resolve(p, radius) {
    let hit = false; const s = this.size, i = Math.floor(p.x / s), j = Math.floor(p.z / s);
    for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) for (const c of this.cells.get(a * 9973 + b) ?? []) {
      const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), min = c.r + radius;
      if (d < min && d > 1e-4) { p.x = c.x + dx / d * min; p.z = c.z + dz / d * min; hit = true; }
    }
    return hit;
  }
}
