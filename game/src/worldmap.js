// The map: painted from the real height field and roads, used full-screen (M) and as the round minimap.
import { HALF, PLACES, REGIONS } from './config.js';
import { walkRoute } from './roads.js';

export class WorldMap {
  constructor(game) { this.game = game; this.canvas = document.getElementById('map-canvas'); this.mini = document.getElementById('minimap'); this.open = false; this.sheet = this.paint(900); this.canvas.addEventListener('click', (e) => this.click(e)); this.canvas.addEventListener('contextmenu', (e) => { e.preventDefault(); game.guide.pin = null; game.guide.refresh(); }); }
  /** Hill-shaded, contoured chart, one pixel at a time from the same terrain the player stands on. */
  paint(size) {
    const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'), im = g.createImageData(size, size), t = this.game.terrain, ink = t.normalAt(0, 0).clone(), col = this.game.sky.fill.color.clone(), k = HALF * 2 / size;
    for (let j = 0, q = 0; j < size; j++) for (let i = 0; i < size; i++, q += 4) {
      const x = i * k - HALF, z = j * k - HALF, h = t.heightAt(x, z); t.normalAt(x, z, ink, 5); let r, a, b; const light = Math.min(1.1, Math.max(0.6, 0.86 + (ink.x * -0.75 + ink.z * -0.6) * 0.42));
      if (h < 0) { const d = Math.max(-26, h) / -26, wave = h > -5 && Math.abs((-h * 1.1) % 1.6) < 0.3 ? 18 : 0; r = 150 - d * 78 + wave; a = 200 - d * 62 + wave; b = 196 - d * 40 + wave; } else { t.colorAt(x, z, h, ink.y, col).convertLinearToSRGB(); const line = Math.floor(h / 14) !== Math.floor(t.heightAt(x + k, z + k) / 14) ? 0.86 : 1, m = 255 * light * line; r = (col.r * 0.82 + 0.17) * m; a = (col.g * 0.82 + 0.15) * m; b = (col.b * 0.82 + 0.1) * m; }
      im.data[q] = r; im.data[q + 1] = a; im.data[q + 2] = b; im.data[q + 3] = 255;
    }
    g.putImageData(im, 0, 0); g.lineJoin = g.lineCap = 'round'; for (const [w, s] of [[6, '#5b3d28'], [3.6, '#ffeec4']]) { g.lineWidth = w; g.strokeStyle = s; for (const l of this.game.roads.lines) { g.beginPath(); l.forEach((n, i) => { const p = this.game.roads.points[n]; g[i ? 'lineTo' : 'moveTo']((p.x + HALF) / k, (p.z + HALF) / k); }); g.stroke(); } } return c;
  }
  toggle(on = !this.open) { this.open = on; document.getElementById('map').hidden = !on; if (on) { this.game.input.release(); this.draw(); } else this.game.input.lock(); }
  click(e) {
    const b = this.canvas.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * HALF * 2 - HALF, z = (e.clientY - b.top) / b.height * HALF * 2 - HALF, hearth = this.game.village.hearths.find((h) => h.lit && Math.hypot(h.x - x, h.z - z) < 24);
    if (hearth) { this.toggle(false); this.game.travel(hearth); return; } const p = PLACES.find((q) => Math.hypot(q.x - x, q.z - z) < 50); this.game.guide.pin = p ? { x: p.x, z: p.z + (p.id === 'spire' ? 205 : 34) } : { x, z }; this.game.guide.refresh(); this.game.audio.pluck(4); this.draw();
  }
  icon(g, x, y, s, color, awake) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? s * 0.55 : s; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); g.lineWidth = s * 0.28; g.strokeStyle = '#3a2a2a'; g.fillStyle = awake ? color : '#e9e2d6'; g.stroke(); g.fill(); if (!awake) { g.fillStyle = color; g.beginPath(); g.arc(x, y, s * 0.36, 0, 7); g.fill(); } }
  marks(g, at, scale) {
    const { guide, focus, quests, village, feathers, wind } = this.game, route = walkRoute(guide.route, 15 / scale); g.fillStyle = '#d8352a'; for (const p of route) { const [x, y] = at(p); g.beginPath(); g.arc(x, y, 3.1, 0, 7); g.fill(); }
    for (const v of wind.vents) if (wind.isOpen(v)) { const [x, y] = at(v); g.strokeStyle = '#fff'; g.lineWidth = 2; for (const r of [3, 6]) { g.beginPath(); g.arc(x, y, r, 0.4, 5.4); g.stroke(); } }
    for (const f of feathers.list) if (!f.found && Math.hypot(f.x - focus.x, f.z - focus.z) < 170) { const [x, y] = at(f); g.fillStyle = '#fff6b8'; g.fillRect(x - 2, y - 2, 4, 4); }
    for (const h of village.hearths) if (h.lit) { const [x, y] = at(h); g.fillStyle = '#ff7a2d'; g.strokeStyle = '#3a2a2a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y - 9); g.lineTo(x + 6, y + 4); g.lineTo(x - 6, y + 4); g.closePath(); g.fill(); g.stroke(); }
    for (const p of PLACES) this.icon(g, ...at(p), scale > 0.6 ? 11 : 13, p.color, p.id === 'landing' || wind.awake.has(p.id)); if (guide.goal) { const [x, y] = at(guide.goal); g.strokeStyle = '#d8352a'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 16, 0, 7); g.stroke(); }
    const [x, y] = at(focus); g.save(); g.translate(x, y); g.rotate(Math.PI - this.game.heading); g.beginPath(); g.moveTo(0, -12); g.lineTo(8, 9); g.lineTo(0, 4); g.lineTo(-8, 9); g.closePath(); g.fillStyle = '#fff'; g.strokeStyle = '#1d2a3a'; g.lineWidth = 3; g.stroke(); g.fill(); g.restore();
  }
  draw() {
    const g = this.canvas.getContext('2d'), k = 900 / (HALF * 2); g.drawImage(this.sheet, 0, 0); this.marks(g, (p) => [(p.x + HALF) * k, (p.z + HALF) * k], k); g.textAlign = 'center'; g.lineJoin = 'round';
    for (const p of PLACES) { const x = (p.x + HALF) * k, y = (p.z + HALF) * k; for (const [text, font, dy] of [[p.name, '700 19px Georgia, serif', 31], [p.instrument ?? 'home port', 'italic 14px Georgia, serif', 48]]) { g.font = font; g.lineWidth = 5; g.strokeStyle = 'rgba(255,248,226,.92)'; g.strokeText(text, x, y + dy); g.fillStyle = '#3a2a2a'; g.fillText(text, x, y + dy); } }
  }
  drawMini() { const g = this.mini.getContext('2d'), f = this.game.focus, S = 200, k = 0.42, sk = 900 / (HALF * 2); g.fillStyle = '#5f9aa0'; g.fillRect(0, 0, S, S); g.save(); g.translate(S / 2, S / 2); g.scale(k / sk, k / sk); g.drawImage(this.sheet, -(f.x + HALF) * sk, -(f.z + HALF) * sk); g.restore(); this.marks(g, (p) => { let x = (p.x - f.x) * k, y = (p.z - f.z) * k; const d = Math.hypot(x, y); if (d > 88 && REGIONS.includes(p)) { x *= 88 / d; y *= 88 / d; } return [S / 2 + x, S / 2 + y]; }, 0.5); }
}
