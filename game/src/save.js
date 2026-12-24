// Keeps progress in this browser only; the game runs fine where storage is blocked.
const KEY = 'windwright-1';
export function readSave() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } }
export function clearSave() { try { localStorage.removeItem(KEY); } catch { /* nothing kept */ } }
export function writeSave(g) { try { localStorage.setItem(KEY, JSON.stringify({ x: g.focus.x, z: g.focus.z, awake: [...g.wind.awake], won: g.quests.won, feathers: g.feathers.list.flatMap((f, i) => (f.found ? [i] : [])), hearths: g.village.hearths.filter((h) => h.lit).map((h) => h.id), hour: g.sky.hour, played: g.played, travelled: g.travelled })); } catch { /* play on */ } }
