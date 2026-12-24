// The main task: which instruments are awake, which one you are tracking, and the finale on the Quiet Spire.
import { REGIONS, SPIRE } from './config.js';
import { TRIALS } from './trials.js';
import { shared } from './materials.js';

export class QuestLog {
  constructor(game) { this.game = game; this.trials = Object.fromEntries(REGIONS.map((r) => [r.id, new TRIALS[r.id](game, r)])); this.tracked = REGIONS[0]; this.waves = {}; this.won = false; }
  get count() { return REGIONS.filter((r) => this.trials[r.id].done).length; }
  /** The trial you are standing in, if it is still unsolved. */
  get active() { const f = this.game.focus, r = REGIONS.find((p) => Math.hypot(p.x - f.x, p.z - f.z) < 235 && !this.trials[p.id].done); return r ? this.trials[r.id] : null; }
  spots() { const t = this.active, list = t?.started ? [...t.spots] : []; if (this.count === 5 && !this.won) list.push({ at: SPIRE, r: 9, label: 'Ring the Great Carillon', use: () => this.finale() }); return list; }
  wake(id, quiet = false) {
    const mark = this.game.landmarks.byId(id); mark.awake = true; this.game.wind.awake.add(id); this.waves[id] = quiet ? 400 : 1; if (quiet) { this.trials[id].done = true; this.trials[id].group.visible = id === 'amberfold' || id === 'cinder'; mark.power = 1; }
    if (this.tracked.id === id) this.track(REGIONS.find((r) => !this.trials[r.id].done) ?? SPIRE); if (quiet) return;
    this.game.audio.wake(this.count); this.game.hud.banner(mark.place.instrument, this.count === 5 ? 'All five sing. A great updraft rises at the foot of the Quiet Spire.' : 'The wind returns. An updraft opens here, and sails fill.'); this.game.save();
  }
  track(place) { this.tracked = place; this.game.guide?.refresh(true); }
  finale() { this.won = true; this.wake('spire'); this.game.audio.wake(6); this.game.hud.ending(this.game); this.game.save(); }
  update(dt, time) {
    REGIONS.forEach((r, i) => { if (this.waves[r.id] && this.waves[r.id] < 400) this.waves[r.id] += dt * 60; shared.sleepers.value[i].z = this.waves[r.id] ?? 0; });
    for (const t of Object.values(this.trials)) if (!t.done && Math.hypot(t.place.x - this.game.focus.x, t.place.z - this.game.focus.z) < 260) t.update(dt, time);
  }
  get title() { return this.won ? 'The island sings' : this.count === 5 ? 'Ring the Great Carillon' : `Wake ${this.tracked.instrument ?? this.tracked.name}`; }
  get detail() { const t = this.active; if (this.won) return 'Roam free: find every feather, or ride the wind.'; if (this.count === 5) return 'Ride the great updraft south of the Quiet Spire up to the summit.'; if (t?.started) return t.hint; return t ? `Speak with ${this.game.folk.wardenOf(t.place.id)} the warden at the foot of ${t.place.instrument}` : `Follow the petal trail to ${this.tracked.name}`; }
}
