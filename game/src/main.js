// Windwright: builds the island, runs the loop and ties walking, sailing, trials, map and sound together.
import * as THREE from '../vendor/three.module.min.js';
import { HOME } from './config.js';
import { RoadNetwork } from './roads.js';
import { Terrain } from './terrain.js';
import { Sky } from './sky.js';
import { Colliders } from './colliders.js';
import { Landmarks } from './landmarks.js';
import { Village } from './village.js';
import { Vegetation } from './vegetation.js';
import { WindField } from './wind.js';
import { Player } from './player.js';
import { SailCart } from './sailcart.js';
import { FollowCamera } from './camera.js';
import { QuestLog } from './quests.js';
import { Folk } from './folk.js';
import { Wildlife } from './wildlife.js';
import { Feathers } from './feathers.js';
import { RouteGuide } from './routeguide.js';
import { WorldMap } from './worldmap.js';
import { Hud } from './hud.js';
import { Input } from './input.js';
import { Soundscape } from './audio.js';
import { clearSave, readSave, writeSave } from './save.js';
import { stageShot } from './shots.js';

const $ = (id) => document.getElementById(id);
class Game {
  constructor() {
    this.renderer = new THREE.WebGLRenderer({ canvas: $('game'), antialias: true, powerPreference: 'high-performance' }); Object.assign(this.renderer, { toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.02 }); this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene(); this.input = new Input($('game')); this.audio = new Soundscape(); this.roads = new RoadNetwork(); this.terrain = new Terrain(this.roads); this.scene.add(this.terrain.mesh);
    this.sky = new Sky(this.scene); this.colliders = new Colliders(); this.landmarks = new Landmarks(this.scene); this.landmarks.addColliders(this.colliders); this.village = new Village(this.scene, this.terrain, this.colliders); this.plants = new Vegetation(this.scene, this.terrain, this.colliders); this.wind = new WindField(this.scene, this.terrain);
    this.player = new Player(this.scene, this.terrain, this.wind, this.colliders); this.cart = new SailCart(this.scene, this.terrain, this.wind, this.colliders); this.camera = new FollowCamera(this.terrain); this.riding = false; this.focus = this.player.pos; this.quests = new QuestLog(this); this.folk = new Folk(this); this.wildlife = new Wildlife(this.scene, this.terrain); this.feathers = new Feathers(this); this.guide = new RouteGuide(this); this.map = new WorldMap(this); this.hud = new Hud(this);
    this.state = 'title'; this.played = this.travelled = this.sinceSave = 0; this.player.place(HOME.x, HOME.z + 24); this.cart.place(HOME.x + 5, HOME.z + 20, Math.PI); this.camera.update(0.1, this.player, 'foot', 0, true); this.resize(); addEventListener('resize', () => this.resize()); this.bindMenus();
  }
  get heading() { return this.riding ? this.cart.yaw : this.player.yaw; }
  get paused() { return this.state !== 'play' || this.map.open; }
  resize() { this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); this.renderer.setSize(innerWidth, innerHeight, false); this.camera.lens.aspect = innerWidth / innerHeight; this.camera.lens.updateProjectionMatrix(); }
  bindMenus() {
    const saved = readSave(); $('continue').hidden = !saved; $('continue').onclick = () => { this.restore(saved); this.play(); }; $('begin').onclick = () => { clearSave(); this.play(); this.hud.toast('Mira waits just ahead. Walk up and press E.'); };
    $('resume').onclick = () => this.play(); $('roam').onclick = () => { $('ending').hidden = true; this.play(); }; $('game').addEventListener('click', () => { if (!this.paused) this.input.lock(); }); $('map-close').onclick = () => this.map.toggle(false);
  }
  play() { this.state = 'play'; $('title').hidden = $('pause').hidden = true; $('hud').hidden = false; this.audio.start(); this.audio.voices = this.quests.count; this.input.lock(); }
  pause() { this.state = 'pause'; $('pause').hidden = false; this.input.release(); this.save(); }
  save() { writeSave(this); }
  restore(s) { for (const id of s.awake) if (id !== 'spire') this.quests.wake(id, true); if (s.won) { this.quests.won = true; this.landmarks.byId('spire').awake = true; this.wind.awake.add('spire'); } s.feathers.forEach((i) => this.feathers.take(i)); this.village.hearths.forEach((h) => { h.lit ||= s.hearths.includes(h.id); }); this.sky.hour = s.hour; this.played = s.played; this.travelled = s.travelled; this.player.place(s.x, s.z); this.cart.place(s.x + 4, s.z + 3, Math.PI); }
  travel(h) { if (this.riding) this.dismount(); this.player.place(h.x + 3, h.z + 3); this.cart.place(h.x + 7, h.z + 2, Math.PI); this.camera.update(0.1, this.player, 'foot', 0, true); this.guide.refresh(); this.hud.toast(`You wake by the hearth at ${h.name}.`); }
  mount() { const p = this.player; if (!p.grounded || p.swimming) { this.hud.toast('The sail-cart needs firm ground.'); return; } if (this.cart.pos.distanceTo(p.pos) > 7) this.cart.place(p.pos.x, p.pos.z, p.yaw); this.riding = p.riding = true; this.focus = this.cart.pos; this.audio.pluck(1); }
  dismount() { const c = this.cart, p = this.player; this.riding = p.riding = false; p.place(c.pos.x + Math.cos(c.yaw) * 2.4, c.pos.z - Math.sin(c.yaw) * 2.4); p.vel.copy(c.vel).multiplyScalar(0.4); p.yaw = c.yaw; p.figure.root.rotation.set(0, p.yaw, 0); this.focus = p.pos; }
  /** Nearest thing to press E at: folk, trial props, unlit hearths. */
  findSpot() { let best = null, d = Infinity; const hearths = this.village.hearths.filter((h) => !h.lit).map((h) => ({ at: h, r: 4.5, label: 'Light the hearth', use: () => { h.lit = true; this.audio.chime(1); this.hud.toast(`Hearth lit at ${h.name}. Click it on the map to travel here.`); this.save(); } })); for (const s of [...this.folk.spots(), ...this.quests.spots(), ...hearths]) { const e = Math.hypot(s.at.x - this.focus.x, s.at.z - this.focus.z); if (e < s.r + (this.riding ? 3 : 0) && e < d && Math.abs((s.at.y ?? this.focus.y) - this.focus.y) < 14) { best = s; d = e; } } return best; }
  controls(dt) {
    const i = this.input; if (this.hud.talk) { this.hud.prompt(null); if (i.pressed('use') || i.pressed('jump')) this.hud.nextLine(); return false; }
    const spot = this.findSpot(); this.hud.prompt(spot?.label); if (spot && i.pressed('use')) spot.use(); if (i.pressed('cart')) this.riding ? this.dismount() : this.mount(); return !this.hud.talk;
  }
  step(dt, input = this.input, free = true) {
    const before = this.focus.clone(); if (this.riding) { this.cart.update(dt, free ? input : null); const p = this.player; this.cart.seat(p.pos); p.yaw = this.cart.yaw; p.vel.copy(this.cart.vel); p.draw(dt); p.figure.root.quaternion.copy(this.cart.root.quaternion); } else { if (free) this.player.update(dt, input, this.camera.yaw); else this.player.draw(dt); this.cart.update(dt, null); }
    for (const e of this.player.events.splice(0)) this.audio.puff(e === 'cape' ? 1400 : 420, 0.25, 0.22); const moved = this.focus.distanceTo(before); if (moved < 5) this.travelled += moved; this.animateWorld(dt); this.camera.update(dt, this.riding ? this.cart : this.player, this.riding ? 'cart' : this.player.gliding ? 'glide' : 'foot', this.heading);
  }
  animateWorld(dt) { const f = this.focus, t = this.wind.time; this.wind.update(dt, f); this.sky.update(dt, f, this.camera.lens.position); this.landmarks.update(dt, t); this.village.update(t, this.sky.night); this.plants.update(f); this.quests.update(dt, t); this.folk.update(dt, t); this.wildlife.update(dt, t, f); this.feathers.update(t); this.guide.update(dt, t); }
  frame(dt) {
    const i = this.input; if (this.state === 'title') { const t = this.wind.time * 0.02 + 2.5, l = this.camera.lens; this.animateWorld(dt); l.position.set(HOME.x + Math.sin(t) * 150, 62, HOME.z + 60 + Math.cos(t) * 60); l.lookAt(0, 70, 0); }
    else { if (i.pressed('mute')) this.audio.mute(); if (this.state === 'play') { if (i.pressed('map') || (this.map.open && i.pressed('pause'))) this.map.toggle(); else if (i.pressed('pause') || i.pressed('help')) this.pause(); } else if (i.pressed('pause')) this.play();
      if (!this.paused) { this.played += dt; this.camera.look(i.dx, i.dy, i.wheel); this.step(dt, i, this.controls(dt)); this.hud.update(dt); this.audio.update(dt, { power: this.wind.strengthAt(this.focus.x, this.focus.z), speed: this.riding ? this.cart.speed : this.player.speed, grounded: this.player.grounded, riding: this.riding }); if ((this.sinceSave += dt) > 15) { this.sinceSave = 0; this.save(); } } }
    i.endFrame(); this.renderer.render(this.scene, this.camera.lens);
  }
  run() { let last = performance.now(); const tick = (now) => { const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000)); last = now; this.frame(dt); requestAnimationFrame(tick); }; requestAnimationFrame(tick); }
}
requestAnimationFrame(() => setTimeout(() => { const game = window.windwright = new Game(); $('loading').hidden = true; const shot = new URLSearchParams(location.search).get('shot'); if (shot) stageShot(game, shot); else game.run(); }, 30));
