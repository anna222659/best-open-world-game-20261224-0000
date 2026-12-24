// Staged moments for screenshots (?shot=...): sets the scene, then plays the real game rules forward.
import { REGIONS } from './config.js';
const hold = (...keys) => ({ held: (k) => keys.includes(k), pressed: () => false, get run() { return keys.includes('run'); }, axisX: 0, axisY: keys.includes('up') ? 1 : 0 });
const SCENES = {
  sail(g) { g.sky.hour = 17.1; g.quests.wake('amberfold', true); g.quests.track(REGIONS[1]); ride(g, -752, 446, 1.75, 55); g.camera.yaw = 1.93; g.camera.pitch = 0.1; },
  map(g) { SCENES.sail(g); g.map.toggle(true); },
  race(g) { g.sky.hour = 9.5; g.quests.wake('amberfold', true); g.quests.wake('palefell', true); const t = g.quests.trials.saltglass; t.begin(); g.quests.track(REGIONS[1]); t.next = 2; t.clock = 47; const a = t.marks[1].at, b = t.marks[2].at; ride(g, a.x, a.z, Math.atan2(b.x - a.x, b.z - a.z), 75); g.camera.yaw = g.cart.yaw - 0.5; g.camera.pitch = 0.12; },
  glide(g) { g.sky.hour = 18.2; for (const id of ['amberfold', 'palefell', 'cinder']) g.quests.wake(id, true); g.quests.track(REGIONS[4]); g.player.place(-420, -190, 62); g.player.yaw = g.camera.yaw = -2.2; play(g, hold('up'), 50); g.camera.yaw = -2.12; g.camera.pitch = 0.16; },
};
function ride(g, x, z, yaw, steps) { g.player.place(x, z); g.cart.place(x, z, yaw); g.player.yaw = g.camera.yaw = yaw; g.mount(); play(g, hold('up'), steps); }
function play(g, input, steps) { for (let i = 0; i < steps; i++) g.step(1 / 30, input); }
export function stageShot(g, name) { g.state = 'play'; document.getElementById('title').hidden = true; document.getElementById('hud').hidden = false; SCENES[name]?.(g); const s = g.riding ? g.cart : g.player; g.camera.update(0.1, s, g.riding ? 'cart' : g.player.gliding ? 'glide' : 'foot', g.heading, true); g.guide.refresh(); g.animateWorld(0.016); g.hud.region = null; g.hud.clock = 0; g.hud.update(1); document.getElementById('banner').className = ''; if (g.map.open) g.map.draw(); g.renderer.render(g.scene, g.camera.lens); document.body.dataset.ready = '1'; }
