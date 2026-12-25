import { blueprint, point } from './plan.ts'

const b = blueprint({
  id: 'turbine',
  name: 'Turbine',
  number: '04',
  halfX: 21,
  halfZ: 21,
  height: 8,
  light: 'night',
  base: 'concrete',
  accent: '#ae94fa',
  description: 'Ring routes • Twin galleries',
  flanks: [point(0, -18), point(0, 18)],
  zones: { north: 'Intake', south: 'Exhaust', mid: 'Core', upper: 'Gallery' },
  tactic:
    'The full-height core hides rotations. Both galleries overlook its approaches but leave a passage directly underneath. Watch your back when taking the outer ring.',
})
// A plus-shaped building with corners closed off. Opposed firing galleries
// run across the flag approaches, with a walkable path under each.
// The gallery can see over the cooling jackets. The stepped pressure
// vessel and full-height spindle still separate opposite firing positions.
b.wall(0, 0, 8, 8, 4.31, 'generator')
b.wall(0, 0, 5.6, 5.6, 4.97, 'generator')
b.wall(0, 0, 4.24, 4.24, 8, 'generator')
b.wall(0, -4.7, 4.2, 1.4, 4.09, 'generator')
b.wall(0, 4.7, 4.2, 1.4, 4.09, 'generator')
b.wall(-4.7, 0, 1.4, 4.2, 4.09, 'generator')
b.wall(4.7, 0, 1.4, 4.2, 4.09, 'generator')
for (const s of [-1, 1]) {
  const side = s < 0 ? 'blue' : 'red'
  b.base(side, 15.6 * s, 0)
  b.deck(9 * s, 0, 4, 12, 3.1, 'metal', true)
  b.perch(8.5 * s, 4, 3.1)
  b.perch(8.5 * s, -4, 3.1)
  b.wall(12.55 * s, 0, 1.6, 5, 5.5)
  b.wall(18 * s, 0, 1.25, 6.87, 3.6)
  b.cover(7.25 * s, 0, 0.5, 4, 1.15, 3.1)
  b.floor(0, 8 * s, 24, 5, 'metal')
  b.floor(0, 17.6 * s, 16, 6.8, 'wood')
  b.wall(0, 14.7 * s, 5.5, 1.6, 4.8)
  b.cover(0, 10.5 * s, 3.2, 1.2, 1.05, 0, 'bench')
  for (const t of [-1, 1]) {
    b.wall(17 * s, 19.5 * t, 8, 3)
    b.wall(18.9 * s, 11.6 * t, 4.2, 2.39)
    b.wall(13.95 * s, 11.3 * t, 1.18, 3.42, 5.3)
    b.wall(15.3 * s, 15.69 * t, 4.45, 1.21, 4.5)
    b.wall(11.3 * s, 19.65 * t, 3.4, 2.7)
    b.wall(15 * s, 7 * t, 2.35, 4.5, 4.4)
    b.cover(19.34 * s, 6.15 * t, 1.8, 1.86, 2.4, 0, s === t ? 'bottles' : 'transformer')
    b.deck(9 * s, 5.5 * t, 4, 1, 2.74, 'concrete')
    b.ramp(9 * s, 9.5 * t, 4, 7, t < 0 ? 'S' : 'N', 3.1)
    b.cover(4.6 * s, 12.5 * t, 1.45, 3.3, 2.7, 0, 'switchgear')
    b.cover(7.9 * s, 17 * t, 1.9, 2.2, 2.35, 0, s === t ? 'transformer' : 'bottles')
    b.spawn(side, 19.77 * s, 2.52 * t, 17.7 * s, 4.85 * t)
    b.spawn(side, 19.37 * s, 7.88 * t, 16.51 * s, 8.22 * t)
    b.spawn(side, 15.71 * s, 11.45 * t, 16 * s, 14 * t)
    b.spawn(side, 19.5 * s, 14.02 * t, 15 * s, 14.1 * t)
    b.spawn(side, 16.04 * s, 17.15 * t, 11.74 * s, 17.45 * t)
    b.spawn('free', 5.6 * s, 19.3 * t, 0, 18.7 * t)
  }
  b.spawn(side, 19.6 * s, 0, 19.6 * s, 3.6 * s)
}
b.pickup('scout', 0, -8)
b.pickup('launcher', 0, 7.65)
b.pickup('shotgun', 0, 18)
b.route('lane', [-15.6, 0], [-14, 3.6], [-7, 3.6], [-5, 6], [0, 7.65], [5, 6], [7, 3.6], [14, 3.6], [15.6, 0])
b.route('lane', [-14, -3.6], [-7, -3.6], [-5, -6], [0, -8], [5, -6], [7, -3.6], [14, -3.6])
b.route(
  'flank',
  [-12.55, 4],
  [-12.55, 12],
  [-8, 14.8],
  [-5.85, 15.72],
  [-3, 18],
  [3, 18],
  [5.85, 15.72],
  [8, 14.8],
  [12.55, 12],
  [12.55, 4],
)
b.route('flank', [-12.55, -4], [-12.55, -13], [-9, -14.5], [-9, 14.5])
b.route('sight', [-8.5, -4.5], [0, -9], [8.5, -4.5])
b.route('sight', [-8.5, 4.5], [0, 9], [8.5, 4.5])
export default b.plan
