import { blueprint, point } from './plan.ts'

// A stepped island surrounded by a broken ambulatory. The four axial
// approaches are open. The diagonal gates feed the ring behind the columns.
const level = 2.25
const b = blueprint({
  id: 'court',
  name: 'Sun Court',
  number: 'H2',
  holdout: true,
  halfX: 24.5,
  halfZ: 24.5,
  height: 11,
  light: 'oasis',
  base: 'gravel',
  accent: '#ffc259',
  description: 'Sunlit ruins • Encircled sanctuary',
  flanks: [point(11, -11), point(-11, 11)],
  zones: { north: 'Sun Gate', south: 'Gardens', mid: 'Cloister', upper: 'Sanctuary' },
  tactic:
    'Keep moving around the altar. Four ramps lead up to the sanctuary and every fallen column can hide an approach.',
})
b.base('blue', 0, 0, level)
b.base('red', 22, 0)
for (const side of ['N', 'S', 'E', 'W'] as const) b.overlook(side, 1.35)
b.deck(0, 0, 13, 13, level, 'concrete')
b.floor(0, 0, 9, 49, 'concrete')
b.floor(0, 0, 49, 9, 'concrete')
for (const s of [-1, 1]) {
  b.ramp(9.5 * s, 0, 6, 4.8, s < 0 ? 'E' : 'W', level, 'concrete')
  b.ramp(0, 9.5 * s, 4.8, 6, s < 0 ? 'S' : 'N', level, 'concrete')
  b.cover(2.7 * s, 0, 1.35, 3.4, 1.08, level, 'altar')
  b.perch(0, 4 * s, level)
  b.wall(18.5 * s, 0, 2, 5, 3.75, 'ruin')
  b.wall(0, 18.5 * s, 5, 2, 3.75, 'ruin')
  b.spawn('blue', 0, s * 4, 0, 20 * s, level)
  b.spawn('blue', s * 5, 0, s * 20, 0, level)
  b.spawn('red', s * 22, 0, s * 22, 7 * s)
  b.spawn('red', 0, s * 22, 7 * s, s * 22)
  for (const t of [-1, 1]) {
    b.wall(5.4 * s, 5.4 * t, 1.5, 1.5, level + (s === t ? 6.5 : 4.7), 'obelisk')
    b.cover(3.65 * s, 6.02 * t, 1.91, 0.89, 1.05, level, 'ruin')
    b.wall(9 * s, 9 * t, 2.5, 2.5, s === t ? 3.7 : 6.8, 'obelisk')
    b.cover(9.7 * s, 4.7 * t, 4.4, 1.28, 1.15, 0, 'ruin')
    b.cover(4.7 * s, 10.6 * t, 1.4, 3.5, 1.21, 0, 'ruin')
    b.wall(15.8 * s, 6 * t, 2, 3, 6.5, 'pier')
    b.wall(6 * s, 15.8 * t, 3, 2, 6.5, 'pier')
    b.wall(18.5 * s, 13 * t, 2.1, 7, s === t ? 4.5 : 2.6, 'ruin')
    b.wall(13 * s, 18.5 * t, 7, 2.1, s === t ? 2.6 : 4.5, 'ruin')
    b.wall(22.5 * s, 22.5 * t, 4, 4, 7.5, 'obelisk')
    b.cover(13.6 * s, 13.6 * t, 2.25, 2.25, 1.19, 0, 'altar')
    b.spawn('blue', 3 * s, 3.7 * t, 4 * s, 19 * t, level)
    b.spawn('blue', 7 * s, 6.8 * t, 14 * s, 6 * t)
    b.spawn('blue', 13.6 * s, 3.5 * t, 8 * s, 0)
    b.spawn('blue', 3 * s, 13.8 * t, 0, 9 * t)
    b.spawn('red', s * 22, t * 7, s * 22, 0)
    b.spawn('red', s * 22, t * 16, s * 22, 0)
    b.spawn('red', s * 7, t * 22, 0, t * 22)
    b.spawn('red', s * 16, t * 22, 0, t * 22)
  }
  b.route(
    'flank',
    [-14, 0],
    [-13, 4 * s],
    [-12, 8 * s],
    [-11.5, 11.5 * s],
    [0, 14 * s],
    [11.5, 11.5 * s],
    [12, 8 * s],
    [13, 4 * s],
    [14, 0],
  )
}
b.spawn('blue', 0, 0, 0, -14, level)
b.pickup('launcher', 0, 0, level)
b.pickup('shotgun', -13.5, -9)
b.pickup('scout', 13.5, 9)
b.route('lane', [0, -16], [0, -6, level], [0, 6, level], [0, 16])
b.route('sight', [0, -16], [0, 0, level], [0, 16])
b.route('sight', [-16, 0], [-5, 0, level])
b.route('sight', [16, 0], [5, 0, level])
export default b.plan
