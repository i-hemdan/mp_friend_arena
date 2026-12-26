import { blueprint, point } from './plan.ts'

export const shaftHalf = 9.9
export const foundationHalf = 5.64
export function onGrate(x: number, z: number, pad = 0) {
  const r = Math.max(Math.abs(x), Math.abs(z))
  return r > foundationHalf - pad && r < shaftHalf + pad
}
const b = blueprint({
  id: 'turbine',
  name: 'Turbine',
  number: '04',
  halfX: 31.5,
  halfZ: 31.5,
  height: 8,
  light: 'night',
  base: 'concrete',
  accent: '#ae94fa',
  description: 'Generator shaft • Twin galleries',
  flanks: [point(0, -27), point(0, 27)],
  zones: { north: 'Intake', south: 'Exhaust', mid: 'Core', upper: 'Gallery' },
  tactic:
    'The full-height core hides rotations. Both galleries overlook its approaches but leave a passage directly underneath. Watch your back when taking the outer ring.',
})
// A plus-shaped building with corners closed off. Opposed firing galleries
// run across the flag approaches, with a walkable path under each.
// The gallery can see over the cooling jackets. The stepped pressure
// vessel and full-height spindle still separate opposite firing positions.
// The service grating is load-bearing. Its floor and footsteps stay at y=0.
b.floor(0, 0, shaftHalf * 2, shaftHalf * 2, 'metal')
b.wall(0, 0, 8, 8, 4.31, 'generator')
b.wall(0, 0, 5.6, 5.6, 4.97, 'generator')
b.wall(0, 0, 4.24, 4.24, 8, 'generator')
b.wall(0, -4.7, 4.2, 1.4, 4.09, 'generator')
b.wall(0, 4.7, 4.2, 1.4, 4.09, 'generator')
b.wall(-4.7, 0, 1.4, 4.2, 4.09, 'generator')
b.wall(4.7, 0, 1.4, 4.2, 4.09, 'generator')
for (const s of [-1, 1]) {
  const side = s < 0 ? 'blue' : 'red'
  b.base(side, 23.4 * s, 0)
  b.deck(13.5 * s, 0, 6, 18, 3.1, 'metal', true)
  b.perch(12.75 * s, 6, 3.1)
  b.perch(12.75 * s, -6, 3.1)
  b.wall(18.825 * s, 0, 2.4, 7.5, 5.5)
  b.wall(27 * s, 0, 1.875, 10.305, 3.6)
  b.cover(10.875 * s, 0, 0.75, 6, 1.15, 3.1)
  b.floor(0, 12 * s, 36, 7.5, 'metal')
  b.floor(0, 26.4 * s, 24, 10.2, 'wood')
  b.wall(0, 22.05 * s, 8.25, 2.4, 4.8)
  b.cover(0, 15.75 * s, 3.2, 1.2, 1.05, 0, 'bench')
  for (const t of [-1, 1]) {
    b.wall(25.5 * s, 29.25 * t, 12, 4.5)
    b.wall(28.35 * s, 17.4 * t, 6.3, 3.585)
    b.wall(20.925 * s, 16.95 * t, 1.77, 5.13, 5.3)
    b.wall(22.95 * s, 23.535 * t, 6.675, 1.815, 4.5)
    b.wall(16.95 * s, 29.475 * t, 5.1, 4.05)
    b.wall(22.5 * s, 10.5 * t, 3.525, 6.75, 4.4)
    b.cover(29.01 * s, 9.225 * t, 1.8, 1.86, 2.4, 0, s === t ? 'bottles' : 'transformer')
    b.deck(13.5 * s, 8.25 * t, 6, 1.5, 2.74, 'concrete')
    b.ramp(13.5 * s, 14.25 * t, 6, 10.5, t < 0 ? 'S' : 'N', 3.1)
    b.cover(6.9 * s, 18.75 * t, 1.45, 4.95, 2.7, 0, 'switchgear')
    b.cover(11.85 * s, 25.5 * t, 1.9, 2.2, 2.35, 0, s === t ? 'transformer' : 'bottles')
    b.spawn(side, 29.655 * s, 3.78 * t, 26.55 * s, 7.275 * t)
    b.spawn(side, 29.055 * s, 11.82 * t, 24.765 * s, 12.33 * t)
    b.spawn(side, 23.565 * s, 17.175 * t, 24 * s, 21 * t)
    b.spawn(side, 29.25 * s, 21.03 * t, 22.5 * s, 21.15 * t)
    b.spawn(side, 24.06 * s, 25.725 * t, 17.61 * s, 26.175 * t)
    b.spawn('free', 8.4 * s, 28.95 * t, 0, 28.05 * t)
  }
  b.spawn(side, 29.4 * s, 0, 29.4 * s, 5.4 * s)
}
b.pickup('scout', 0, -12)
b.pickup('launcher', 0, 11.475)
b.pickup('shotgun', 0, 27)
b.route(
  'lane',
  [-23.4, 0],
  [-21, 5.4],
  [-10.5, 5.4],
  [-7.5, 9],
  [0, 11.475],
  [7.5, 9],
  [10.5, 5.4],
  [21, 5.4],
  [23.4, 0],
)
b.route('lane', [-21, -5.4], [-10.5, -5.4], [-7.5, -9], [0, -12], [7.5, -9], [10.5, -5.4], [21, -5.4])
b.route(
  'flank',
  [-18.825, 6],
  [-18.825, 18],
  [-12, 22.2],
  [-8.775, 23.58],
  [-4.5, 27],
  [4.5, 27],
  [8.775, 23.58],
  [12, 22.2],
  [18.825, 18],
  [18.825, 6],
)
b.route('flank', [-18.825, -6], [-18.825, -19.5], [-13.5, -21.75], [-13.5, 21.75])
b.route('sight', [-12.75, -6.75], [0, -13.5], [12.75, -6.75])
b.route('sight', [-12.75, 6.75], [0, 13.5], [12.75, 6.75])
export default b.plan
