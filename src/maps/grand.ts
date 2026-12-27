import { blueprint, point } from './plan.ts'

// The pool is drained to the same datum as the staff passages. The raised
// coping has exits from both sides, independently of the galleries above.
const b = blueprint({
  id: 'grand',
  name: 'The Grand',
  number: '06',
  halfX: 34.5,
  halfZ: 24.5,
  height: 10,
  light: 'atrium',
  base: 'concrete',
  accent: '#f5b46d',
  description: 'Drained pool • Hotel balconies',
  flanks: [point(0, -20), point(0, 19.5)],
  zones: { north: 'Kitchen', south: 'Reception', mid: 'Baths', upper: 'Balcony', upperAbove: 2.55 },
  tactic:
    'Cross the empty pool for the launcher or climb the balconies to cover a runner. The kitchen and reception pass behind both galleries.',
})
export const rim = 1.44
export const balcony = 3.6
for (const s of [-1, 1]) {
  const side = s < 0 ? 'blue' : 'red'
  b.base(side, s * 25, 0)
  b.deck(11 * s, 0, 3, 18, rim, 'concrete')
  b.deck(0, s * 7.25, 19, 3.5, rim, 'concrete')
  b.ramp(7.5 * s, 0, 4, 4, s < 0 ? 'W' : 'E', rim, 'concrete')
  b.ramp(14.5 * s, 0, 4, 4, s < 0 ? 'E' : 'W', rim, 'concrete')
  b.ramp(0, s * 3.5, 4, 4, s < 0 ? 'N' : 'S', rim, 'concrete')
  b.deck(0, 12 * s, 16, 5, balcony, 'wood', true)
  b.cover(0, 9.72 * s, 5.6, 0.42, 1, balcony, 'balustrade')
  b.cover(0, 14.28 * s, 8, 0.42, 0.98, balcony, 'balustrade')
  b.wall(s * 20, 0, 1.4, 7)
  b.wall(s * 28, 0, 1.45, 6.5)
  b.wall(0, 15.5 * s, 8, 0.85)
  b.floor(0, 19.9 * s, 40, 9.1, s < 0 ? 'metal' : 'wood')
  b.floor(27.6 * s, 0, 13.8, 49, 'wood')
  for (const t of [-1, 1]) {
    b.ramp(13 * s, 12 * t, 10, 5, s < 0 ? 'E' : 'W', balcony, 'wood')
    b.perch(5 * s, 10.8 * t, balcony)
    b.wall(s * 5.75, t * 13.55, 1.3, 1.3, balcony - 0.36, 'pier')
    b.wall(s * 20, t * 11.5, 1.2, 9)
    b.wall(s * 20, t * 22, 1.4, 5)
    b.wall(s * 14, t * 15.5, 10.6, 0.85)
    b.lintel(s * 6.35, t * 15.5, 4.7, 0.85, 3.19, 10, 'portal')
    b.lintel(s * 20, t * 17.75, 1.2, 3.5, 3.62, 10, 'portal')
    b.lintel(s * 20, t * 5.25, 1.2, 3.5, 4.83, 10, 'portal')
    b.wall(s * 25.75, t * 11.5, 1.3, 9)
    b.wall(s * 30.5, t * 16.45, 8, 0.9)
    b.wall(s * 29, t * 21.1, 1.4, 3.1)
    b.wall(s * 15.55, t * 5.5, 1.5, 1.5, 10, 'pier')
    b.cover(5 * s, 7.2 * t, 3.1, 1.35, 1.07, rim, 'lounger')
    b.cover(s * 24.25, t * 9, 1.35, 2.5, 1.15, 0, 'lounger')
    b.cover(s * 31.4, t * 8, 1.55, 3.5, 1.2, 0, 'bar')
    b.cover(s * 25, t * 21.8, 2.9, 1.45, 1.2, 0, 'lounger')
    b.spawn(side, s * 31.5, t * 1, s * 26, t * 7)
    b.spawn(side, s * 28, t * 10, s * 29, 0)
    b.spawn(side, s * 31, t * 14, s * 29, 0)
    b.spawn(side, s * 32, t * 20, s * 29, t * 18)
    b.spawn('free', 13 * s, 21.75 * t, 0, t * 21)
  }
  b.cover(6.3 * s, -18.5, 5.1, 1.9, 1.06, 0, 'island')
  b.wall(14.5 * s, -18.1, 3.4, 2, 2.65, 'coldstore')
  b.cover(6 * s, -23.4, 6.6, 2.2, 1.16, 0, 'island')
  b.cover(7.8 * s, 18.25, 1.55, 3.5, 1.2, 0, 'bar')
  b.wall(13 * s, 19, 1.65, 1.65, 10, 'pier')
  b.cover(15.8 * s, 22.75, 3.9, 1.35, 1.04, 0, 'lounger')
  b.spawn('free', s * 3.9, -3.75, 0, 0)
}
b.cover(0, 21, 10.6, 1.6, 1.23, 0, 'bar')
b.wall(0, -23.45, 4, 2.1, 2.65, 'coldstore')
b.pickup('shotgun', 0, -19.7)
b.pickup('launcher', 0, 0)
b.pickup('scout', 0, 12, balcony)
b.route(
  'lane',
  [-25, 0],
  [-22, -5],
  [-18, -5],
  [-17, 0],
  [-12, 0],
  [-9, 0],
  [-5, 0],
  [5, 0],
  [9, 0],
  [12, 0],
  [17, 0],
  [18, 5],
  [22, 5],
  [25, 0],
)
for (const t of [-1, 1]) {
  b.route(
    'flank',
    [-23, 11 * t],
    [-23, 17.8 * t],
    [-17.4, 17.8 * t],
    [-17.2, 20.95 * t],
    [-6.1, 21 * t],
    [-5.9, 19.84 * t],
    [5.9, 19.84 * t],
    [6.1, 21 * t],
    [17.2, 20.95 * t],
    [17.4, 17.8 * t],
    [23, 17.8 * t],
    [23, 11 * t],
  )
  b.route('lane', [-19, 12 * t], [-8, 12 * t, balcony], [8, 12 * t, balcony], [19, 12 * t])
  b.route('sight', [-5, 10.8 * t, balcony], [0, 0], [5, 10.8 * t, balcony])
}
export default b.plan
