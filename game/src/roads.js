// Road network: smooth curves through the bends in config, and shortest routes along them.
import { ROADS, JUNCTIONS } from './config.js';
import { lerp } from './noise.js';

export class RoadNetwork {
  constructor() {
    this.points = []; // {x, z, links: [index]}
    this.lines = ROADS.map((road) => this.trace(road));
    this.weldCrossings();
  }
  /** Catmull-Rom through the bends, one point about every 9 m. */
  trace(road) {
    const p = road.map((n) => (typeof n === 'string' ? JUNCTIONS[n] : n)), line = [];
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)];
      const n = Math.max(2, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / 9));
      for (let k = i ? 1 : 0; k <= n; k++) {
        const t = k / n, f = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3);
        const index = this.points.push({ x: f(0), z: f(1), links: [] }) - 1;
        if (line.length) { const prev = line[line.length - 1]; this.points[prev].links.push(index); this.points[index].links.push(prev); }
        line.push(index);
      }
    }
    return line;
  }
  weldCrossings() {
    for (let i = 0; i < this.points.length; i++) for (let j = i + 1; j < this.points.length; j++) {
      const a = this.points[i], b = this.points[j];
      if (Math.hypot(a.x - b.x, a.z - b.z) < 6 && !a.links.includes(j)) { a.links.push(j); b.links.push(i); }
    }
  }
  nearest(x, z) {
    let best = 0, distance = Infinity;
    this.points.forEach((p, i) => { const d = Math.hypot(p.x - x, p.z - z); if (d < distance) { distance = d; best = i; } });
    return { index: best, distance };
  }
  /** Way from one spot to another: by road when that helps, else straight over open country. */
  findRoute(from, to) {
    const a = this.nearest(from.x, from.z), b = this.nearest(to.x, to.z);
    const straight = Math.hypot(from.x - to.x, from.z - to.z);
    if (straight < 90 || a.distance + b.distance > straight) return [from, to].map(({ x, z }) => ({ x, z }));
    const cost = new Float64Array(this.points.length).fill(Infinity), back = new Int32Array(cost.length).fill(-1), done = new Uint8Array(cost.length);
    cost[a.index] = 0;
    for (;;) {
      let at = -1;
      for (let i = 0; i < cost.length; i++) if (!done[i] && cost[i] < Infinity && (at < 0 || cost[i] < cost[at])) at = i;
      if (at < 0 || at === b.index) break;
      done[at] = 1;
      const p = this.points[at];
      for (const n of p.links) { const q = this.points[n], c = cost[at] + Math.hypot(p.x - q.x, p.z - q.z); if (c < cost[n]) { cost[n] = c; back[n] = at; } }
    }
    const route = [];
    for (let i = b.index; i >= 0; i = back[i]) route.unshift({ x: this.points[i].x, z: this.points[i].z });
    return [{ x: from.x, z: from.z }, ...route, { x: to.x, z: to.z }];
  }
}
/** Evenly spaced points along a route, for petals in the world and dashes on the map. */
export function walkRoute(route, step, limit = Infinity) {
  const out = []; let carry = 0;
  for (let i = 1; i < route.length && out.length < limit; i++) {
    const a = route[i - 1], b = route[i], len = Math.hypot(b.x - a.x, b.z - a.z);
    for (let d = step - carry; d <= len && out.length < limit; d += step) out.push({ x: lerp(a.x, b.x, d / len), z: lerp(a.z, b.z, d / len) });
    carry = (carry + len) % step;
  }
  return out;
}
export const routeLength = (r) => r.reduce((s, p, i) => (i ? s + Math.hypot(p.x - r[i - 1].x, p.z - r[i - 1].z) : 0), 0);
