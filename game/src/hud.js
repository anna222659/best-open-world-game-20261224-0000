// On-screen words and dials: task card, compass, wind rose, prompts, talk box, banners and the ending.
import { FEATHERS, PLACES, REGIONS } from './config.js';
import { angleTo } from './noise.js';
import { regionAt } from './terrain.js';

const $ = (id) => document.getElementById(id);
export class Hud {
  constructor(game) { this.game = game; this.talk = null; this.clock = 0; this.region = null; this.compass = $('compass').getContext('2d'); this.rose = $('rose').getContext('2d'); $('pips').innerHTML = REGIONS.map((r) => `<i id="pip-${r.id}" style="--c:${r.color}"></i>`).join(''); }
  toast(text) { $('toast').textContent = text; $('toast').className = 'show'; clearTimeout(this.fade); this.fade = setTimeout(() => { $('toast').className = ''; }, 3600); }
  banner(title, text) { $('banner').innerHTML = '<b></b><span></span>'; $('banner').firstChild.textContent = title; $('banner').lastChild.textContent = text; $('banner').className = 'show'; clearTimeout(this.hide); this.hide = setTimeout(() => { $('banner').className = ''; }, 5200); }
  converse(name, lines, then) { this.talk = { name, lines, at: 0, then }; this.showLine(); }
  showLine() { $('talk').hidden = false; $('talk-name').textContent = this.talk.name; $('talk-text').textContent = this.talk.lines[this.talk.at]; }
  nextLine() { const t = this.talk; if (++t.at < t.lines.length) { this.showLine(); return; } this.talk = null; $('talk').hidden = true; t.then?.(); }
  prompt(text) { $('prompt').hidden = !text; if (text) $('prompt-text').textContent = text; }
  ending(game) { const m = Math.floor(game.played / 60); $('ending-text').textContent = `Five instruments and one carillon hold the wind again. You wandered for ${m} minutes, crossed ${(game.travelled / 1000).toFixed(1)} km and found ${game.player.feathers} of ${FEATHERS} sky-feathers.`; setTimeout(() => { $('ending').hidden = false; game.input.release(); }, 5500); }
  update(dt) {
    if ((this.clock -= dt) > 0) return; this.clock = 0.06; const { quests: q, guide, focus, player } = this.game;
    $('task-title').textContent = q.title; $('task-detail').textContent = q.detail; $('task-way').textContent = guide.goal ? `${Math.round(guide.length)} m${guide.pin ? ' to your marker' : ' by this route'}` : ''; for (const r of REGIONS) $(`pip-${r.id}`).className = q.trials[r.id].done ? 'lit' : '';
    $('feathers').textContent = `${player.feathers}/${FEATHERS}`; $('stamina').style.transform = `scaleX(${player.stamina})`; $('stamina').parentNode.style.opacity = player.stamina < 0.99 ? 1 : 0;
    const r = regionAt(focus.x, focus.z); if (r && r !== this.region) { this.region = r; this.banner(r.name, r.instrument ? `Home of ${r.instrument}` : 'Where the road begins'); } this.drawCompass(); this.drawRose(); this.game.map.drawMini();
  }
  drawCompass() {
    const g = this.compass, W = 560, yaw = this.game.camera.yaw, at = (a) => W / 2 - angleTo(yaw, a) * 190; g.clearRect(0, 0, W, 50); g.textAlign = 'center'; g.fillStyle = '#fff'; g.shadowColor = 'rgba(20,20,40,.7)'; g.shadowBlur = 4;
    for (let i = 0; i < 24; i++) { const x = at(i * Math.PI / 12); if (x > 10 && x < W - 10) { g.globalAlpha = 1 - (Math.abs(x - W / 2) / (W / 2)) ** 2; if (i % 6 === 0) { g.font = '700 17px Georgia, serif'; g.fillText('SENW'[[0, 1, 2, 3][i / 6]], x, 19); } else g.fillRect(x - 1, 8, 2, i % 3 ? 5 : 9); } }
    const f = this.game.focus; for (const p of PLACES) { const x = at(Math.atan2(p.x - f.x, p.z - f.z)); if (x > 14 && x < W - 14) { g.globalAlpha = 1; this.game.map.icon(g, x, 36, 8, p.color, this.game.wind.awake.has(p.id)); } } g.globalAlpha = 1;
  }
  drawRose() {
    const g = this.rose, { wind, focus, camera, riding, cart } = this.game, power = wind.strengthAt(focus.x, focus.z), a = camera.yaw - wind.angle; g.clearRect(0, 0, 120, 120); g.save(); g.translate(60, 60); g.fillStyle = 'rgba(28,36,54,.55)'; g.beginPath(); g.arc(0, 0, 54, 0, 7); g.fill(); g.lineWidth = 5; g.strokeStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.arc(0, 0, 49, 0, 7); g.stroke(); g.strokeStyle = '#ffb03a'; g.beginPath(); g.arc(0, 0, 49, -1.57, -1.57 + Math.min(1, power / 1.25) * 6.28); g.stroke();
    g.rotate(a); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -34); g.lineTo(11, -14); g.lineTo(4, -17); g.lineTo(4, 30); g.lineTo(-4, 30); g.lineTo(-4, -17); g.lineTo(-11, -14); g.fill(); g.restore(); $('speed').textContent = `${Math.round((riding ? cart.speed : this.game.player.speed) * 3.6)} km/h`; $('trim').textContent = riding ? `sail ${Math.round(cart.trim() * 100)}%` : 'wind';
  }
}
