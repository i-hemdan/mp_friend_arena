import { blueprint, point } from './plan.ts'

const b = blueprint({
  id: 'switchyard',
  name: 'Switchyard',
  number: '03',
  halfX: 37.5,
  halfZ: 30,
  height: 6.6,
  light: 'sunset',
  base: 'gravel',
  accent: '#efba4d',
  description: 'Freight lanes • Raised siding',
  flanks: [point(0, -18, 2.4), point(0, 21)],
  zones: { north: 'Dock', south: 'Timber', mid: 'Freight', upper: 'Siding' },
  tactic:
    'Both teams can rush the northern loading dock. The southern timber path breaks the long angles. Cut through the open wagons at midfield to switch routes.',
})
b.overlook('N', 1.28, 36.6)
b.floor(0, -18, 75, 12, 'concrete')
b.floor(0, 0, 75, 9, 'metal')
b.floor(0, 18, 58.5, 12, 'wood')
b.deck(0, -18, 24, 8.4, 2.4, 'wood')
b.cover(0, -21.45, 5.4, 1.008, 1.1, 2.4, 'lumber')
for (const s of [-1, 1]) {
  const side = s < 0 ? 'blue' : 'red'
  b.base(side, 28.5 * s, 0)
  b.ramp(16.5 * s, -18, 9, 8.4, s < 0 ? 'E' : 'W', 2.4, 'wood')
  b.cover(8.25 * s, -14.4, 3.75, 0.874, 1.15, 2.4, 'crate')
  b.perch(8.25 * s, -15.75, 2.4)
  b.wall(24 * s, 0, 2.25, 9, 4.2)
  b.wall(33 * s, 0, 1.8, 7.5, 4.2)
  b.cover(30.675 * s, -6.915, 3.375, 1.893, 1.13, 0, 'covered')
  b.wall(28.5 * s, -16.395, 1.792, 8.76, 3, 'covered')
  b.wall(33 * s, -22.5, 9, 3, 4, 'shed')
  b.wall(27 * s, -24.825, 1.725, 3.675, 4.3)
  b.wall(21 * s, -27.75, 3.024, 4.5, 3, 'crate')
  b.wall(19.5 * s, -9.75, 10.5, 2.76, 3.6, s > 0 ? 'tank' : 'boxcar')
  // Both northern cars stand on the same pair of rails.
  b.wall(7.5 * s, -9.75, 6, 2.52, 3.6, s > 0 ? 'boxcar' : 'flatcar')
  b.cover(13.35 * s, -3.195, 1.45, 1.45, 1.2, 0, 'coil')
  // Drop-centre wagons. Loaded ends conceal the wheelsets. Their open
  // bays sit one small step above the rails, beneath a solid steel roof.
  const car = 7.05 * s
  for (const k of [-1, 1]) b.wall(car + k * 2.375, 0, 1.85, 2.04, 3.1, 'throughCar')
  b.cover(car, 0, 2.9, 2.04, 0.22, 0, 'throughCar')
  b.lintel(car, 0, 2.9, 2.04, 2.82, 3.1, 'throughCar')
  b.cover(15 * s, 0, 4.05, 2.016, 1.14, 0, 'crate')
  b.wall(22.5 * s, 9.75, 12, 3.12, 3.2, s < 0 ? 'tank' : 'pipes')
  b.cover(25.5 * s, 15, 1.8, 1.8, 1.17, 0, 'coil')
  b.wall(32.25 * s, 17.25, 1.904, 9.75, 3.6, 'lumber')
  b.wall(19.5 * s, 24.6, 3, 10.8, 4.5, 'shed')
  b.wall(10.5 * s, 12.45, 2.24, 9.75, 3.6, s < 0 ? 'covered' : 'lumber')
  b.cover(6.9 * s, 23.4, 6.75, 2.464, 2.2, 0, 'lumber')
  b.cover(4.5 * s, 9.6, 3.3, 1.568, 1.14, 0, s > 0 ? 'crate' : 'covered')
  b.cover(13.5 * s, -26.25, 4.5, 2.24, 1.14, 0, s < 0 ? 'covered' : 'lumber')
  b.spawn(side, 35.25 * s, 0, 34.35 * s, 7.5)
  // Start behind the tall tarped load, out of the raised siding's
  // sightline. Face the gap between the load and the low pallet.
  b.spawn(side, 34.5 * s, -12.48, 25.5 * s, -8.475)
  b.spawn(side, 34.5 * s, -18, 33 * s, -10.5)
  b.spawn(side, 34.5 * s, -28.125, 25.5 * s, -27.9)
  b.spawn(side, 24.6 * s, -28.125, 24.9 * s, -16.5)
  // Keep the opening between the tank and the timber stack out of the spawn view.
  b.spawn(side, 35.1 * s, 8.1, 30 * s, 4.35)
  b.spawn(side, 35.1 * s, 19.5, 34.5 * s, 25.5)
  b.spawn(side, 31.5 * s, 27, 22.5 * s, 24)
  b.spawn(side, 22.95 * s, 24.75, 24 * s, 18)
  b.spawn('free', 10.5 * s, -28.05, 3 * s, -27)
  b.spawn('free', 10.5 * s, 27, 0, 27)
}
b.wall(0, 16.5, 4, 2.1, 3.15, 'forklift')
b.pickup('scout', 0, -17.7, 2.4)
b.pickup('launcher', 0, 0)
b.pickup('shotgun', 0, 21)
b.route(
  'lane',
  [-28.5, 0],
  [-27, -6.15],
  [-21, -6.15],
  [-14.4, -5.775],
  [-14.1, -6.15],
  [-9.96, -4.875],
  [-9.75, -3.525],
  [-3.3, -3.45],
  [0, 0],
  [3.3, 3.45],
  [7.5, 3],
  [15, 4.5],
  [21, 6.15],
  [27, 6.15],
  [28.5, 0],
)
b.route(
  'flank',
  [-29.25, -4.5],
  [-26.1, -5.625],
  [-26.25, -7.95],
  [-25.5, -18],
  [25.5, -18],
  [26.25, -7.95],
  [26.1, -5.625],
  [29.25, -4.5],
)
b.route(
  'flank',
  [-29.85, 6],
  [-30, 17.7],
  [-21, 17.7],
  [-14.25, 18.9],
  [-5.7, 19.35],
  [0, 21],
  [5.7, 19.35],
  [14.25, 18.9],
  [21, 17.7],
  [30, 17.7],
  [29.85, 6],
)
b.route('sight', [-25.5, -24.45], [25.5, -24.45])
b.route('sight', [-13.5, 5.4], [13.5, 5.4])
export default b.plan
