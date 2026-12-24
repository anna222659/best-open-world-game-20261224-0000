// Keyboard and mouse state, with one-press checks and pointer lock (or drag) for looking around.
const KEYS = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', ShiftLeft: 'run', ShiftRight: 'run', Space: 'jump', KeyE: 'use', Enter: 'use', KeyF: 'cart', KeyM: 'map', Tab: 'map', Escape: 'pause', KeyP: 'pause', KeyH: 'help', KeyN: 'mute' };
export class Input {
  constructor(canvas) {
    this.down = new Set(); this.fresh = new Set(); this.dx = this.dy = this.wheel = 0; this.canvas = canvas; this.locked = false;
    addEventListener('keydown', (e) => { const k = KEYS[e.code]; if (!k) return; e.preventDefault(); if (!e.repeat) this.fresh.add(k); this.down.add(k); });
    addEventListener('keyup', (e) => this.down.delete(KEYS[e.code])); addEventListener('blur', () => this.down.clear());
    addEventListener('mousemove', (e) => { if (this.locked || (e.buttons && e.target === canvas)) { this.dx += e.movementX; this.dy += e.movementY; } });
    canvas.addEventListener('wheel', (e) => { this.wheel += e.deltaY; }, { passive: true });
    document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === canvas; });
  }
  lock() { try { this.canvas.requestPointerLock()?.catch?.(() => {}); } catch { /* dragging still works */ } }
  release() { if (this.locked) document.exitPointerLock(); }
  held(k) { return this.down.has(k); }
  pressed(k) { return this.fresh.has(k); }
  get run() { return this.held('run'); }
  get axisX() { return (this.held('right') ? 1 : 0) - (this.held('left') ? 1 : 0); }
  get axisY() { return (this.held('up') ? 1 : 0) - (this.held('down') ? 1 : 0); }
  endFrame() { this.fresh.clear(); this.dx = this.dy = this.wheel = 0; }
}
