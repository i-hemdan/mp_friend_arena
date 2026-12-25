import { blueprint, point } from './plan.ts'

const b = blueprint({
  id: 'relay',
  name: 'High Relay',
  number: '05',
  halfX: 29,
  halfZ: 21,
  height: 8.5,
  light: 'day',
  base: 'gravel',
  accent: '#a3cc78',
  description: 'Diagonal bases • Hill fort',
  flanks: [point(0, -17.8), point(0, 17.8)],
  zones: { north: 'North bend', south: 'South bend', mid: 'Low road', upper: 'Fort' },
  tactic:
    'Opposite corners feed into a high fort. Its ramps face the enemy exits. Drop down on the far side or carry the flag through the low perimeter bends.',
})
for (const side of ['N', 'E', 'S', 'W'] as const) b.overlook(side, 1.17)
b.deck(0, 0, 13, 13, 3.8, 'concrete')
b.wall(0, 0, 2.8, 2.8, 6.95, 'station')
b.floor(0, 0, 58, 8, 'concrete')
for (const s of [-1, 1]) {
  const side = s < 0 ? 'blue' : 'red'
  b.base(side, 22 * s, -10 * s)
  b.ramp(11 * s, 0, 9, 4.8, s < 0 ? 'E' : 'W', 3.8, 'metal')
  b.ramp(0, 11 * s, 4.8, 9, s < 0 ? 'S' : 'N', 3.8, 'metal')
  b.cover(4 * s, -5.95 * s, 3.9, 1.1, 1.12, 3.8, 'sandbags')
  b.cover(5.95 * s, 4.4 * s, 1.1, 3.2, 1.12, 3.8, 'sandbags')
  b.perch(4.1 * s, -4.55 * s, 3.8)
  b.floor(19 * s, -10 * s, 20, 12, 'concrete')
  b.floor(15 * s, 15 * s, 19, 6, 'wood')
  b.wall(26 * s, 17 * s, 6, 8, 7, 'outcrop')
  b.wall(19 * s, 19 * s, 8, 4, 6.7, 'outcrop')
  b.wall(18 * s, -9.75 * s, 2.4, 6.5, 6.3, 'hut')
  b.wall(21.8 * s, -5 * s, 6.8, 1.96, 4.9, 'hut')
  b.wall(25.6 * s, -10.5 * s, 1.4, 5.7, 4.6)
  b.wall(22.5 * s, -16 * s, 6, 2.08, 4.6, 'hut')
  b.wall(13 * s, -18 * s, 2, 6, 6.25, 'outcrop')
  b.cover(17 * s, -15.6 * s, 2.1, 1.8, 1.22, 0, 'cases')
  b.cover(11 * s, -9.6 * s, 3.3, 3.3, 2.85, 0, 'diesel')
  b.wall(15.8 * s, -5.5 * s, 4.5, 1.7, 4.3)
  b.cover(21 * s, -0.85 * s, 3.6, 1.6, 3.85, 0, 'covered')
  b.wall(18.65 * s, 0.47 * s, 1.32, 4.53, 4.8)
  b.wall(24 * s, 4.65 * s, 10, 2.4, 5.25, 'hut')
  b.wall(12 * s, 6.5 * s, 5.2, 2.4, 4.2, 'hut')
  b.wall(8 * s, 12 * s, 2, 5, 3, 'outcrop')
  b.cover(16 * s, 12 * s, 3.2, 3, 1.2, 0, s < 0 ? 'cases' : 'logs')
  b.wall(5.9 * s, 18.4 * s, 2.1, 5.2, 5, 'outcrop')
  b.cover(2 * s, 18.1 * s, 2, 1.7, 0.75, 0, 'radio')
  b.spawn(side, 27.5 * s, -9 * s, 27 * s, -4 * s)
  b.spawn(side, 27.55 * s, -13.35 * s, 27 * s, -18 * s)
  b.spawn(side, 26.8 * s, -18.5 * s, 21 * s, -18 * s)
  b.spawn(side, 16 * s, -19 * s, 22 * s, -18.4 * s)
  b.spawn(side, 22.92 * s, -18.75 * s, 16 * s, -18.55 * s)
  b.spawn(side, 22 * s, -6.9 * s, 25.8 * s, -7.2 * s)
  b.spawn(side, 27 * s, 0.45 * s, 22 * s, 1 * s)
  b.spawn(side, 23.4 * s, 2.23 * s, 18 * s, 2 * s)
  b.spawn(side, 23.85 * s, -13.82 * s, 19 * s, -13.76 * s)
  b.spawn(side, 20.35 * s, 1.77 * s, 24 * s, 1.72 * s)
  b.spawn('free', 10 * s, 19 * s, 12 * s, 14 * s)
}
b.pickup('launcher', 0, 3.6, 3.8)
b.pickup('scout', 0, -3.6, 3.8)
b.pickup('shotgun', 0, 17.8)
b.pickup('shotgun', 0, -17.8)
b.route(
  'lane',
  [-22, 10],
  [-24.6, 6.7],
  [-27, 6.7],
  [-26.9, 2.5],
  [-17.3, 2.75],
  [-16, 0],
  [-4, 0],
  [-3, -3],
  [3, -3],
  [4, 0],
  [16, 0],
  [17.3, -2.75],
  [26.9, -2.5],
  [27, -6.7],
  [24.6, -6.7],
  [22, -10],
)
b.route(
  'flank',
  [-22, 10],
  [-19, 14.3],
  [-14.5, 14],
  [-10, 14],
  [-6, 13],
  [-3.3, 16.5],
  [0, 16.6],
  [4, 15.05],
  [6.5, 15.05],
  [9.7, 15.05],
  [11, 14.4],
  [17, 6],
  [17, 2.5],
  [17, -2.35],
  [18.8, -2.9],
  [26.5, -3.6],
  [26.8, -6.5],
  [24.6, -6.6],
  [22, -10],
)
b.route('flank', [0, -19], [0, -4], [3, -2], [3, 2], [0, 4], [0, 19])
b.route('sight', [-4.1, 4.55], [-24, 3])
b.route('sight', [4.1, -4.55], [24, -3])
export default b.plan
