// Shared constants of the island: its size, its regions, landmarks, roads and tuning numbers.
export const HALF = 1100;
export const CELL = 5;
export const GRID = (HALF * 2) / CELL + 1;
export const SEA = 0;

/** Five sleeping regions, each with one giant wind instrument, its warden and its own ground colours. */
export const REGIONS = [
  { id: 'amberfold', name: 'Amberfold', instrument: 'The Petal Mill', x: -560, z: 400, color: '#f2b233',
    low: '#c9a53f', high: '#e3c66a', rock: '#a9825a', tree: 'gold' },
  { id: 'saltglass', name: 'Saltglass Flats', instrument: 'The Tide Harp', x: 600, z: 380, color: '#4fd0d8',
    low: '#e6ddcc', high: '#d9cdbb', rock: '#b6a79c', tree: 'reed' },
  { id: 'cinder', name: 'Cinder Steps', instrument: 'The Ember Gong', x: 640, z: -340, color: '#ff6a3d',
    low: '#c9683f', high: '#dd8a55', rock: '#9c412f', tree: 'spike' },
  { id: 'palefell', name: 'Palefell', instrument: 'The Frost Pipes', x: 40, z: -720, color: '#9fc4ff',
    low: '#8fb0a0', high: '#f1f5fa', rock: '#7e8aa0', tree: 'pine' },
  { id: 'mossmere', name: 'Mossmere', instrument: 'The Moon Horn', x: -640, z: -330, color: '#c58bff',
    low: '#3f8a5f', high: '#5fa56a', rock: '#566b6b', tree: 'cap' },
];
export const HOME = { id: 'landing', name: 'Tarrow Landing', x: 40, z: 740, color: '#fff1cf',
  low: '#7fae4e', high: '#a5c360', rock: '#93836c', tree: 'round' };
export const SPIRE = { id: 'spire', name: 'The Quiet Spire', instrument: 'The Great Carillon', x: 0, z: -20,
  color: '#ffe9a8', low: '#79aa58', high: '#9dbb78', rock: '#8c8296', tree: 'round', top: 205 };
export const PLACES = [...REGIONS, HOME, SPIRE];

/** Roads as named junctions and hand-placed bends: routes, wheels and the map all read these. */
export const ROADS = [
  ['landing', [-190, 700], [-380, 560], 'amberfold'],
  ['amberfold', [-690, 230], [-720, 20], [-690, -180], 'mossmere'],
  ['mossmere', [-560, -520], [-330, -640], [-140, -690], 'palefell'],
  ['palefell', [230, -690], [430, -590], [560, -470], 'cinder'],
  ['cinder', [720, -170], [660, 40], [690, 220], 'saltglass'],
  ['saltglass', [470, 560], [270, 660], 'landing'],
  ['landing', [90, 560], [-20, 420], 'foot'],
  ['foot', [-190, 330], [-380, 330], 'amberfold'],
  ['foot', [210, 260], [380, 330], 'saltglass'],
  ['mossmere', [-430, -290], [-230, -300], [0, -330], [220, -260], [430, -330], 'cinder'],
  ['palefell', [90, -520], [0, -330]],
];
export const JUNCTIONS = { foot: [10, 270] };
for (const p of PLACES) JUNCTIONS[p.id] = [p.x, p.z + 34];

export const WALK = 5.2, RUN = 9.5, JUMP = 8.5, GRAVITY = 21;
export const GLIDE = { sink: 2.3, speed: 15 };
export const CART = { push: 9, sail: 25, turn: 1.75, grip: 5 };
export const FEATHERS = 30;
