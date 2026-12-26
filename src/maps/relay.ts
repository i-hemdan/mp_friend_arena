import { blueprint, point } from './plan.ts'

const b = blueprint({
  id: 'relay',
  name: 'High Relay',
  number: '05',
  halfX: 43.5,
  halfZ: 31.5,
  height: 8.5,
  light: 'day',
  base: 'gravel',
  accent: '#a3cc78',
  description: 'Snowbound fort • Diagonal bases',
  flanks: [point(0, -26.7), point(0, 26.7)],
  zones: { north: 'North bend', south: 'South bend', mid: 'Low road', upper: 'Fort' },
  tactic:
    'Opposite corners feed into a high fort. Its ramps face the enemy exits. Drop down on the far side or carry the flag through the low perimeter bends.',
})
for (const side of ['N', 'E', 'S', 'W'] as const) b.overlook(side, 1.17)
b.deck(0, 0, 19.5, 19.5, 3.8, 'concrete')
b.wall(0, 0, 4.2, 4.2, 6.95, 'station')
b.floor(0, 0, 87, 12, 'concrete')
for (const s of [-1, 1]) {
  const side = s < 0 ? 'blue' : 'red'
  b.base(side, 33 * s, -15 * s)
  b.ramp(16.5 * s, 0, 13.5, 7.2, s < 0 ? 'E' : 'W', 3.8, 'metal')
  b.ramp(0, 16.5 * s, 7.2, 13.5, s < 0 ? 'S' : 'N', 3.8, 'metal')
  // Seat the sacks flush with the outside of the fort. A narrow strip
  // behind them can catch a player trying to drop to the low road.
  b.cover(6 * s, -9.2 * s, 5.85, 1.1, 1.12, 3.8, 'sandbags')
  b.cover(9.2 * s, 6.6 * s, 1.1, 4.8, 1.12, 3.8, 'sandbags')
  b.perch(6.15 * s, -6.825 * s, 3.8)
  b.floor(28.5 * s, -15 * s, 30, 18, 'concrete')
  b.floor(22.5 * s, 22.5 * s, 28.5, 9, 'wood')
  b.wall(39 * s, 25.5 * s, 9, 12, 7, 'outcrop')
  b.wall(28.5 * s, 28.5 * s, 12, 6, 6.7, 'outcrop')
  b.wall(27 * s, -14.625 * s, 3.6, 9.75, 6.3, 'barracks')
  b.wall(32.7 * s, -7.5 * s, 10.2, 2.94, 4.9, 'hut')
  b.wall(38.4 * s, -15.75 * s, 2.1, 8.55, 4.6)
  b.wall(33.75 * s, -24 * s, 9, 3.12, 4.6, 'hut')
  b.wall(19.5 * s, -27 * s, 3, 9, 6.25, 'outcrop')
  b.cover(25.5 * s, -23.4 * s, 2.1, 1.8, 1.22, 0, 'cases')
  b.cover(16.5 * s, -14.4 * s, 3.3, 3.3, 2.85, 0, 'diesel')
  b.wall(23.7 * s, -8.25 * s, 6.75, 2.55, 4.3)
  b.cover(31.5 * s, -1.275 * s, 5.4, 1.792, 3.85, 0, 'covered')
  b.wall(27.975 * s, 0.705 * s, 1.98, 6.795, 4.8)
  b.wall(36 * s, 6.975 * s, 15, 3.6, 5.25, 'workshop')
  b.wall(18 * s, 9.75 * s, 7.8, 3.6, 4.2, 'hut')
  b.wall(12 * s, 18 * s, 3, 7.5, 3, 'outcrop')
  b.cover(24 * s, 18 * s, 3.2, 3, 1.2, 0, s < 0 ? 'cases' : 'logs')
  b.wall(8.85 * s, 27.6 * s, 3.15, 7.8, 5, 'outcrop')
  b.cover(3 * s, 27.15 * s, 2, 1.7, 0.75, 0, 'radio')
  b.spawn(side, 41.25 * s, -13.5 * s, 40.5 * s, -6 * s)
  b.spawn(side, 41.325 * s, -20.025 * s, 40.5 * s, -27 * s)
  b.spawn(side, 40.2 * s, -27.75 * s, 31.5 * s, -27 * s)
  b.spawn(side, 24 * s, -28.5 * s, 33 * s, -27.6 * s)
  b.spawn(side, 34.38 * s, -28.125 * s, 24 * s, -27.825 * s)
  b.spawn(side, 33 * s, -10.35 * s, 38.7 * s, -10.8 * s)
  b.spawn(side, 40.5 * s, 0.675 * s, 33 * s, 1.5 * s)
  b.spawn(side, 35.1 * s, 3.345 * s, 27 * s, 3 * s)
  b.spawn(side, 35.775 * s, -20.73 * s, 28.5 * s, -20.64 * s)
  b.spawn(side, 30.525 * s, 2.655 * s, 36 * s, 2.58 * s)
  b.spawn('free', 15 * s, 28.5 * s, 18 * s, 21 * s)
}
b.pickup('launcher', 0, 5.4, 3.8)
b.pickup('scout', 0, -5.4, 3.8)
b.pickup('shotgun', 0, 26.7)
b.pickup('shotgun', 0, -26.7)
b.route(
  'lane',
  [-33, 15],
  [-36.9, 10.05],
  [-40.5, 10.05],
  [-40.35, 3.75],
  [-25.95, 4.125],
  [-24, 0],
  [-6, 0],
  [-4.5, -4.5],
  [4.5, -4.5],
  [6, 0],
  [24, 0],
  [25.95, -4.125],
  [40.35, -3.75],
  [40.5, -10.05],
  [36.9, -10.05],
  [33, -15],
)
b.route(
  'flank',
  [-33, 15],
  [-28.5, 21.45],
  [-21.75, 21],
  [-15, 21],
  [-9, 19.5],
  [-4.95, 24.75],
  [0, 24.9],
  [6, 22.575],
  [9.75, 22.575],
  [14.55, 22.575],
  [16.5, 21.6],
  [25.5, 9],
  [25.5, 3.75],
  [25.5, -3.525],
  [28.2, -4.35],
  [39.75, -5.4],
  [40.2, -9.75],
  [36.9, -9.9],
  [33, -15],
)
b.route('flank', [0, -28.5], [0, -6], [4.5, -3], [4.5, 3], [0, 6], [0, 28.5])
b.route('sight', [-6.15, 6.825], [-36, 4.5])
b.route('sight', [6.15, -6.825], [36, -4.5])
export default b.plan
