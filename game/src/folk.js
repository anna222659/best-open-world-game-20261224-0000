// Wardens and villagers: who they are, where they stand and what they say.
import { HOME, REGIONS } from './config.js';
import { Figure } from './figure.js';
import * as THREE from '../vendor/three.module.min.js';

const PEOPLE = [
  { id: 'amberfold', name: 'Odalys', dx: 8, dz: 26, cloak: '#d98f2b', hat: '#7a4a2a', say: ['The Petal Mill has not turned since the hush fell. My barley stands like a painting.', 'See the pale streaks drifting past? That is all the wind we have left. Turn my three vanes so each red head points the way they fly.'], after: 'Hear it hum! Jump in the updraft by the mill and you may glide halfway to Mossmere.' },
  { id: 'saltglass', name: 'Brannoch', dx: 0, dz: 42, cloak: '#3f8f9a', hat: '#e6ddcc', say: ['The Tide Harp wants speed, not strength. Its strings wake when a sail races round it.', 'Take your cart through my seven gates before the breeze forgets you. Across the wind is quickest. Never steer straight into it.'], after: 'Now that is a fair wind. The flats are yours, wayfarer.' },
  { id: 'cinder', name: 'Ishka', dx: 9, dz: 36, cloak: '#a63d2c', hat: '#3a2a2a', say: ['The Ember Gong still dreams. Stand close and it murmurs a tune of five notes.', 'Strike the singing stones in the order they glow. If you lose it, ask the gong again.'], after: 'It shook the dust off every terrace! Even the birds came back.' },
  { id: 'palefell', name: 'Torvald', dx: 14, dz: 36, cloak: '#5f7fb0', hat: '#e9f0f8', say: ['Cold up here, eh? But a warm breath still leaves the ground just east of the pipes.', 'Leap into it and open your kite-cape. Ride up, then follow the five frost rings down the valley.'], after: 'The pipes sing you home. On a clear night you can hear them in Tarrow.' },
  { id: 'mossmere', name: 'Quill', dx: 12, dz: 32, cloak: '#7b4fa0', hat: '#2f8577', say: ['Shh. The Moon Horn is a shell older than the island, and it listens for its seeds.', 'They glow, and they are shy: one shows itself only when you catch the last. Six will do.'], after: 'Look, the moon-light is back in its mouth. Thank you.' },
  { id: 'mira', name: 'Mira', x: HOME.x + 6, z: HOME.z + 12, cloak: '#c4553d', hat: '#f3d9a0', say: ['So you are the windwright! Five instruments once called the wind to this island. All five fell silent in one night.', 'Wake them and climb the Quiet Spire, there in the middle. Its carillon will hold the wind for good.', 'Your sail-cart is ready: press F. The petals on the road show the way, and M opens your map.'], after: 'The wash is flying off the lines. I have never been so happy to chase a sheet.' },
  { id: 'pell', name: 'Old Pell', x: HOME.x - 12, z: HOME.z + 58, cloak: '#4f6f58', hat: '#54453f', say: ['There is one warm updraft on the west shore, past the last house. We used to leap from it as children.', 'And mind the sky-feathers. Thirty of them came down when the wind died. Each makes a cape glide longer.'], after: 'Good sailing weather again.' },
];
export class Folk {
  constructor(game) {
    this.game = game; this.people = PEOPLE.map((p) => { const r = REGIONS.find((q) => q.id === p.id), x = p.x ?? r.x + p.dx, z = p.z ?? r.z + p.dz, f = new Figure({ cloak: p.cloak, hat: p.hat, scarf: r?.color ?? '#fff0cc' }); f.root.position.set(x, game.terrain.heightAt(x, z), z); game.scene.add(f.root, f.scarf); return { ...p, x, z, figure: f, region: r }; });
    this.breeze = new THREE.Vector3();
  }
  wardenOf(id) { return this.people.find((p) => p.id === id).name; }
  spots() { return this.people.map((p) => ({ at: p, r: 3.6, label: `Speak with ${p.name}`, use: () => this.speak(p) })); }
  speak(p) { const q = this.game.quests, over = p.region ? q.trials[p.id].done : q.won; this.game.hud.converse(p.name, over ? [p.after] : p.say, () => { if (p.region && !over) { const t = q.trials[p.id]; if (!t.started) { t.begin(); q.track(p.region); } } }); }
  update(dt, time) { const f = this.game.focus; for (const p of this.people) { const d = Math.hypot(p.x - f.x, p.z - f.z); p.figure.root.visible = p.figure.scarf.visible = d < 260; if (d > 120) continue; if (d < 14) p.figure.root.rotation.y = Math.atan2(f.x - p.x, f.z - p.z); this.breeze.copy(this.game.wind.dir).multiplyScalar(3); p.figure.animate(dt, 'walk', 0, this.breeze, time + p.x); } }
}
