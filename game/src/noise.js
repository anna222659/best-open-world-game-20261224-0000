// Seeded value noise and small maths helpers, so the island is the same every time.
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const angleTo = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

function hash(x, y) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + 1274126177;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
export function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi;
  const s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v);
  const top = lerp(hash(xi, yi), hash(xi + 1, yi), s), low = lerp(hash(xi, yi + 1), hash(xi + 1, yi + 1), s);
  return lerp(top, low, t);
}
export function fbm(x, y, octaves = 4) {
  let sum = 0, amp = 0.5, total = 0;
  for (let i = 0; i < octaves; i++) { sum += noise(x, y) * amp; total += amp; x = x * 2.03 + 17; y = y * 2.03 - 9; amp *= 0.5; }
  return sum / total;
}
export function randomStream(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
