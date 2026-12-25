import { blueprint, point } from './plan.ts'

const b = blueprint({
  id: 'switchyard',
  name: 'Switchyard',
  number: '03',
  halfX: 25,
  halfZ: 20,
  height: 6.6,
  light: 'sunset',
  base: 'gravel',
  accent: '#efba4d',
  description: 'Freight lanes • Raised siding',
  flanks: [point(0, -12, 2.4), point(0, 14)],
  zones: { north: 'Dock', south: 'Timber', mid: 'Freight', upper: 'Siding' },
  tactic:
    'Both teams can rush the northern loading dock. The southern timber path breaks the long angles. Cut between cars at midfield to switch routes.',
})
b.overlook('N', 1.28, 24.4)
b.floor(0, -12, 50, 8, 'concrete')
b.floor(0, 0, 50, 6, 'metal')
b.floor(0, 12, 39, 8, 'wood')
b.deck(0, -12, 16, 5.6, 2.4, 'wood')
b.cover(0, -14.3, 3.6, 0.9, 1.1, 2.4, 'lumber')
for (const s of [-1, 1]) {
  const side = s < 0 ? 'blue' : 'red'
  b.base(side, 19 * s, 0)
  b.ramp(11 * s, -12, 6, 5.6, s < 0 ? 'E' : 'W', 2.4, 'wood')
  b.cover(5.5 * s, -9.6, 2.5, 0.78, 1.15, 2.4, 'crate')
  b.perch(5.5 * s, -10.5, 2.4)
  b.wall(16 * s, 0, 1.5, 6, 4.2)
  b.wall(22 * s, 0, 1.2, 5, 4.2)
  b.cover(20.45 * s, -4.61, 2.25, 1.69, 1.13, 0, 'covered')
  b.wall(19 * s, -10.93, 1.6, 5.84, 3, 'covered')
  b.wall(22 * s, -15, 6, 2, 4, 'shed')
  b.wall(18 * s, -16.55, 1.15, 2.45, 4.3)
  b.wall(14 * s, -18.5, 2.7, 3, 3, 'crate')
  b.wall(13 * s, -6.5, 7, 2.3, 3.6, s > 0 ? 'tank' : 'boxcar')
  // Both northern cars stand on the same pair of rails.
  b.wall(5 * s, -6.5, 4, 2.1, 3.6, s > 0 ? 'boxcar' : 'flatcar')
  b.cover(8.9 * s, -2.13, 1.45, 1.45, 1.2, 0, 'coil')
  b.wall(4.7 * s, 0, 4.4, 1.7, 3.1, 'boxcar')
  b.cover(10 * s, 0, 2.7, 1.8, 1.14, 0, 'crate')
  b.wall(15 * s, 6.5, 8, 2.6, 3.2, s < 0 ? 'tank' : 'pipes')
  b.cover(17 * s, 10, 1.8, 1.8, 1.17, 0, 'coil')
  b.wall(21.5 * s, 11.5, 1.7, 6.5, 3.6, 'lumber')
  b.wall(13 * s, 16.4, 2, 7.2, 4.5, 'shed')
  b.wall(7 * s, 8.3, 2, 6.5, 3.6, s < 0 ? 'covered' : 'lumber')
  b.cover(4.6 * s, 15.6, 4.5, 2.2, 2.2, 0, 'lumber')
  b.cover(3 * s, 6.4, 2.2, 1.4, 1.14, 0, s > 0 ? 'crate' : 'covered')
  b.cover(9 * s, -17.5, 3, 2, 1.14, 0, s < 0 ? 'covered' : 'lumber')
  b.spawn(side, 23.5 * s, 0, 22.9 * s, 5)
  // Start behind the tall tarped load, out of the raised siding's
  // sightline. Face the gap between the load and the low pallet.
  b.spawn(side, 23 * s, -8.32, 17 * s, -5.65)
  b.spawn(side, 23 * s, -12, 22 * s, -7)
  b.spawn(side, 23 * s, -18.75, 17 * s, -18.6)
  b.spawn(side, 16.4 * s, -18.75, 16.6 * s, -11)
  b.spawn(side, 23.4 * s, 6.5, 20 * s, 4)
  b.spawn(side, 23.4 * s, 13, 23 * s, 17)
  b.spawn(side, 21 * s, 18, 15 * s, 16)
  b.spawn(side, 15.3 * s, 16.5, 16 * s, 12)
  b.spawn('free', 7 * s, -18.7, 2 * s, -18)
  b.spawn('free', 7 * s, 18, 0, 18)
}
b.wall(0, 11, 4, 2.1, 3.15, 'forklift')
b.pickup('scout', 0, -11.8, 2.4)
b.pickup('launcher', 0, 0)
b.pickup('shotgun', 0, 14)
b.route(
  'lane',
  [-19, 0],
  [-18, -4.1],
  [-14, -4.1],
  [-9.6, -3.85],
  [-9.4, -4.1],
  [-6.64, -3.25],
  [-6.5, -2.35],
  [-2.2, -2.3],
  [0, 0],
  [2.2, 2.3],
  [5, 2],
  [10, 3],
  [14, 4.1],
  [18, 4.1],
  [19, 0],
)
b.route(
  'flank',
  [-19.5, -3],
  [-17.4, -3.75],
  [-17.5, -5.3],
  [-17, -12],
  [17, -12],
  [17.5, -5.3],
  [17.4, -3.75],
  [19.5, -3],
)
b.route(
  'flank',
  [-19.9, 4],
  [-20, 11.8],
  [-14, 11.8],
  [-9.5, 12.6],
  [-3.8, 12.9],
  [0, 14],
  [3.8, 12.9],
  [9.5, 12.6],
  [14, 11.8],
  [20, 11.8],
  [19.9, 4],
)
b.route('sight', [-17, -16.3], [17, -16.3])
b.route('sight', [-9, 3.6], [9, 3.6])
export default b.plan
