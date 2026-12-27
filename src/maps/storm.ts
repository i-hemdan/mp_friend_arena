import { blueprint, point } from './plan.ts'

const b = blueprint({
  id: 'storm',
  name: 'Stormwatch',
  number: 'H3',
  holdout: true,
  halfX: 22.5,
  halfZ: 27.5,
  height: 11,
  light: 'squall',
  base: 'metal',
  accent: '#82beff',
  description: 'Offshore rescue • Split catwalks',
  flanks: [point(-18, 6), point(18, -6)],
  zones: { north: 'Helipad', south: 'Freight', mid: 'Dispatch', upper: 'Catwalk' },
  tactic:
    'Use the two catwalks to fire across the deck. The helicopter breaks sightlines on the pad. Cut through dispatch to change sides.',
})
const level = 3.45
b.base('blue', 0, 0)
b.base('red', 0, 24)
for (const side of ['N', 'S', 'E', 'W'] as const) b.overlook(side, 1.12)
// The cabin and tail boom are separate targets, leaving room to fire
// beneath the tail. The hangar's door is open from both sides.
b.wall(-2.6, -12.5, 6.8, 2.86, 3.08, 'airframe')
b.lintel(3.25, -12.5, 4.9, 0.92, 1.28, 2.36, 'airframe')
b.wall(6.25, -12.5, 1.1, 0.79, 3.03, 'airframe')
b.lintel(0, 10, 5, 6, 4.4, 5.6, 'hangar')
b.cover(0, 15.8, 4.6, 2, 1.15, 0, 'cases')
b.wall(-4, 20, 6.2, 2.4, 2.55, 'freight')
b.wall(6, 22, 6.2, 2.4, 2.55, 'freight')
for (const s of [-1, 1]) {
  b.deck(14 * s, 0, 4, 20, level, 'metal', true)
  b.wall(14 * s, 7.8 * s, 1.3, 1.4, level - 0.36, 'bulkhead')
  b.wall(14 * s, -7.8 * s, 1.3, 1.4, level - 0.36, 'bulkhead')
  b.cover(12.22 * s, 1 * s, 0.44, 6, 1.08, level, 'bulkhead')
  b.cover(15.78 * s, -3 * s, 0.44, 7, 1.08, level, 'bulkhead')
  b.wall(s * 5.6, 10, 6.2, 6, 5.6, 'hangar')
  b.wall(7.25 * s, 0.6 * s, 2.5, 5.8, 2.68, 'freight')
  b.cover(s * 3, -3.6, 3.4, 1.74, 1.23, 0, 'cases')
  b.cover(s * 7.5, 16, 2.46, 3.6, 1.31, 0, 'cases')
  b.wall(s * 7, -21.5, 6, 2.5, 2.56, 'freight')
  b.wall(s * 19, -14, 2.5, 6.1, 4.76, 'freight')
  b.wall(s * 19, 16, 2.5, 6.1, 2.56, 'freight')
  b.wall(s * 19, 1.2 * s, 2.8, 4.8, 3.18, 'diesel')
  b.perch(14 * s, s * 5.5, level)
  b.spawn('blue', s * 4, 2, 0, -9)
  b.spawn('blue', s * 9, -7, 0, -9)
  b.spawn('blue', s * 10, 4.8, 0, 3)
  b.spawn('blue', s * 4, -7, s * 3, -17)
  b.spawn('blue', s * 10, 11, s * 10, 2)
  b.spawn('blue', s * 14, 0, s * 7, -2, level)
  for (const t of [-1, 1]) {
    b.ramp(14 * s, 15 * t, 4, 10, t < 0 ? 'S' : 'N', level, 'metal')
    b.spawn('blue', s * 14, t * 6, s * 5, t * 4, level)
    b.spawn('red', s * 20.9, t * 23.6, 0, t * 23.6)
    b.spawn('red', s * 14, t * 24, s * 14, t * 17)
    b.spawn('red', s * 6.5, t * 25.6, 0, t * 25.6)
    b.spawn('red', s * 21, t * 10, s * 21, 0)
    b.spawn('red', s * 21, t * 5.4, s * 21, t * 10)
  }
  b.route('flank', [s * 14, -23], [s * 14, -10, level], [s * 14, 10, level], [s * 14, 23])
}
b.spawn('blue', 0, 0, 0, -12)
b.spawn('blue', 0, 6, 0, 0)
b.spawn('blue', 0, 11, 0, 0)
b.pickup('launcher', 0, -17)
b.pickup('scout', -14, 4, level)
b.pickup('shotgun', 0, 9.5)
b.route('lane', [1, -23], [2, -16], [8, -15], [9, -10], [6, -6], [0, -6], [0, 4], [0, 14], [4, 14], [4, 19])
b.route('sight', [-14, -5, level], [0, -7], [14, -6, level])
b.route('sight', [0, -10], [0, 13])
export default b.plan
