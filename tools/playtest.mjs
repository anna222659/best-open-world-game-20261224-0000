// Plays the whole quest: real keys for the opening, then an autopilot that obeys the game's rules for every trial.
export async function playtest(page, url) {
  await page.goto(url); await page.waitForSelector('#loading', { state: 'hidden', timeout: 60000 }); await page.click('#begin'); await page.waitForTimeout(500);
  const at = () => page.evaluate(() => [windwright.focus.x, windwright.focus.z, windwright.riding, windwright.map.open]); const a = await at();
  await page.keyboard.down('w'); await page.waitForTimeout(2500); await page.keyboard.up('w'); const b = await at(); console.log('walked', Math.hypot(b[0] - a[0], b[1] - a[1]).toFixed(1));
  await page.keyboard.press('f', { delay: 60 }); await page.waitForTimeout(900); console.log('riding', (await at())[2]); await page.keyboard.press('m', { delay: 60 }); await page.waitForTimeout(900); console.log('map', (await at())[3]);
  console.log(await page.evaluate(() => {
    const g = windwright, out = [], q = g.quests; g.map.open = false; g.state = 'test'; if (g.riding) g.dismount(); let jump = false;
    const input = (x, y) => { const j = jump; jump = false; return { axisX: x, axisY: y, run: false, held: () => false, pressed: (k) => k === 'jump' && j }; }, bearing = (p) => Math.atan2(p.x - g.focus.x, p.z - g.focus.z), turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
    const until = (done, act, max) => { let t = 0; while (!done() && t < max) { act(); t += 1 / 30; } return `${done() ? 'ok' : 'FAIL'} ${t.toFixed(0)}s`; }, walkTo = (p) => { g.camera.yaw = bearing(p); g.step(1 / 30, input(0, 1)); };
    const start = (id) => { const t = q.trials[id]; if (g.riding) g.dismount(); g.player.place(t.place.x, t.place.z + 50); g.folk.speak(g.folk.people.find((p) => p.id === id)); while (g.hud.talk) g.hud.nextLine(); return t; };
    let t = start('amberfold'); for (let i = 0; i < 24 && !t.done; i++) { const v = t.vanes.findIndex((x) => !x.set); if (v >= 0) t.spots[v].use(); g.step(1 / 30, input(0, 0)); } out.push(`vanes ${t.done}`);
    t = start('cinder'); until(() => t.showing < 0, () => g.step(1 / 30, input(0, 0)), 20); for (const n of t.tune) t.strike(n); out.push(`echo ${t.done}`);
    t = start('mossmere'); out.push('seeds ' + until(() => t.done, () => walkTo(t.marks[t.next].at), 240));
    t = start('saltglass'); g.player.place(t.marks[0].at.x - 12, t.marks[0].at.z - 12); g.mount(); out.push('gates ' + until(() => t.done, () => { const d = turn(g.cart.yaw, bearing(t.marks[t.next].at)); g.step(1 / 30, input(d > 0.06 ? -1 : d < -0.06 ? 1 : 0, Math.abs(d) > 1 && g.cart.speed > 9 ? 0 : 1)); }, 200) + ` clock ${t.clock?.toFixed(0)}`);
    t = start('palefell'); const vent = g.wind.vents[0]; out.push('rings ' + until(() => t.done, () => { const m = t.marks[t.next].at, p = g.player; if (!p.gliding && p.grounded && Math.hypot(vent.x - p.pos.x, vent.z - p.pos.z) > 5) return walkTo(vent); if (!p.gliding) jump = true; walkTo(t.next === 0 && p.pos.y < m.y + 3 ? vent : m); }, 200) + ` at ${t.next}`);
    const v = g.wind.vents[6]; g.player.place(v.x, v.z + 25); out.push('summit ' + until(() => g.player.pos.y > 195 && g.player.grounded, () => { const p = g.player; if (p.grounded && Math.hypot(v.x - p.pos.x, v.z - p.pos.z) > 6) return walkTo(v); if (!p.gliding && p.pos.y < 225) jump = true; walkTo(p.pos.y < v.y + 215 && Math.hypot(p.pos.x, p.pos.z + 20) > 150 ? v : { x: 0, z: -20 }); }, 150));
    until(() => g.findSpot()?.label.startsWith('Ring'), () => walkTo({ x: 0, z: -20 }), 40); g.findSpot()?.use(); out.push(`won ${q.won} woken ${q.count}`); return out.join('\n');
  }));
}
