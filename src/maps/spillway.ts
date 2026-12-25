import { blueprint, point } from './plan.ts'

const b = blueprint({
  id: 'spillway',
  name: 'Spillway',
  number: '02',
  halfX: 27,
  halfZ: 18,
  height: 7.5,
  light: 'overcast',
  base: 'concrete',
  accent: '#57c8cd',
  description: 'Underpass • High bridge',
  flanks: [point(0, -17), point(0, 17)],
  zones: { north: 'North bank', south: 'South bank', mid: 'Basin', upper: 'Bridge' },
  tactic:
    'The bridge looks into both basins. Take the GL2 underneath to stay out of view or climb from either bank. Watch the gravel paths at the edges.',
})
b.overlook('N', 4.785)
b.overlook('S', 4.785)
b.floor(0, 0, 54, 8, 'metal')
b.floor(0, -14, 54, 8, 'gravel')
b.floor(0, 14, 54, 8, 'gravel')
b.deck(0, 0, 4.5, 18, 3.35, 'metal', true)
b.ramp(0, -12.5, 4.5, 7, 'S', 3.35)
b.ramp(0, 12.5, 4.5, 7, 'N', 3.35)
for (const s of [-1, 1]) {
  const side = s < 0 ? 'blue' : 'red'
  b.base(side, 20 * s, 0)
  b.wall(16.8 * s, 0, 2.4, 6.5, 5)
  b.wall(23 * s, 0, 1.4, 6.9, 4.1)
  for (const t of [-1, 1]) {
    b.wall(20.8 * s, 9.4 * t, 2.6, 7.4, 5)
    b.wall(24.6 * s, 5.8 * t, 2.4, 1.2, 3.2)
    b.wall(15 * s, 14.6 * t, 3.2, 6.8, 4.5)
    b.wall(10.5 * s, 7.3 * t, 5, 2.5, 4.7)
    b.cover(6.55 * s, 14.4 * t, 2.4, 2.4, 1.17, 0, s < 0 && t < 0 ? 'sump' : s === t ? 'pump' : 'motor')
    b.cover(8.2 * s, 3.8 * t, 2.4, 2.2, 1.23, 0, s === t ? 'pump' : 'motor')
    b.cover(2.07 * s, 5.85 * t, 0.36, 3.4, 1, 3.35)
    b.deck(1.7 * s, 7.55 * t, 0.85, 1.5, 2.99, 'concrete')
    b.spawn(side, 25.6 * s, 2.22 * t, 22 * s, 5.5 * t)
    b.spawn(side, 24 * s, 10 * t, 23 * s, 14 * t)
    b.spawn(side, 23 * s, 16 * t, 18 * s, 15 * t)
    b.spawn(side, 18.6 * s, 16.5 * t, 18 * s, 9 * t)
    b.spawn(side, 17.65 * s, 13.15 * t, 18 * s, 7.5 * t)
    b.spawn('free', 10 * s, 16 * t, 3 * s, 16 * t)
  }
  b.spawn(side, 25.5 * s, 0, 24 * s, 4 * s)
  b.wall(11.75 * s, 1.25 * s, 2.6, 4, 3.5)
  b.wall(5.65 * s, -7.35 * s, 2, 4, 3.25)
  b.cover(4.7 * s, 1.4 * s, 1.5, 3, 1.17, 0, 'barrier')
  b.perch(0, 4 * s, 3.35)
}
b.pickup('launcher', 0, 0)
b.pickup('scout', 0, -6.15, 3.35)
b.pickup('shotgun', 0, 6.15, 3.35)
b.route(
  'lane',
  [-20, 0],
  [-19, 4.5],
  [-14, 4.5],
  [-12, 3],
  [-6, 0.85],
  [-3.2, 0.85],
  [0, 0],
  [3.2, -0.85],
  [6, -0.85],
  [12, -3],
  [14, -4.5],
  [19, -4.5],
  [20, 0],
)
b.route(
  'flank',
  [-18, 5],
  [-17.5, 9.5],
  [-8, 10.3],
  [-4.5, 11.5],
  [-4, 14],
  [-3, 17],
  [3, 17],
  [4, 14],
  [4.5, 11.5],
  [8, 10.3],
  [17.5, 9.5],
  [18, 5],
)
b.route(
  'flank',
  [-17, -5],
  [-15, -9.5],
  [-7, -10],
  [-4, -13],
  [-3.4, -17],
  [0, -17],
  [0, 17],
  [3.4, 17],
  [4, 13],
  [7, 10],
  [15, 9.5],
  [17, 5],
)
b.route('sight', [-15, -4.7], [0, -3], [15, -4.7])
b.route('sight', [-15, 4.7], [0, 3], [15, 4.7])
export default b.plan
