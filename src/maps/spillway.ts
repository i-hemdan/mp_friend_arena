import { blueprint, point } from './plan.ts'

const b = blueprint({
  id: 'spillway',
  name: 'Spillway',
  number: '02',
  halfX: 40.5,
  halfZ: 27,
  height: 7.5,
  light: 'overcast',
  base: 'concrete',
  accent: '#57c8cd',
  description: 'Underpass • High bridge',
  flanks: [point(0, -25.5), point(0, 25.5)],
  zones: { north: 'North bank', south: 'South bank', mid: 'Basin', upper: 'Bridge' },
  tactic:
    'The bridge looks into both basins. Take the GL2 underneath to stay out of view or climb from either bank. Watch the gravel paths at the edges.',
})
b.overlook('N', 4.785)
b.overlook('S', 4.785)
b.floor(0, 0, 81, 12, 'metal')
b.floor(0, -21, 81, 12, 'gravel')
b.floor(0, 21, 81, 12, 'gravel')
b.deck(0, 0, 6.75, 27, 3.35, 'metal', true)
b.ramp(0, -18.75, 6.75, 10.5, 'S', 3.35)
b.ramp(0, 18.75, 6.75, 10.5, 'N', 3.35)
for (const s of [-1, 1]) {
  const side = s < 0 ? 'blue' : 'red'
  b.base(side, 30 * s, 0)
  b.wall(25.2 * s, 0, 3.6, 9.75, 5)
  b.wall(34.5 * s, 0, 2.1, 10.35, 4.1)
  for (const t of [-1, 1]) {
    b.wall(31.2 * s, 14.1 * t, 3.9, 11.1, 5)
    b.wall(36.9 * s, 8.7 * t, 3.6, 1.8, 3.2)
    b.wall(22.5 * s, 21.9 * t, 4.8, 10.2, 4.5)
    b.wall(15.75 * s, 10.95 * t, 7.5, 3.75, 4.7)
    b.cover(9.825 * s, 21.6 * t, 2.4, 2.4, 1.17, 0, s < 0 && t < 0 ? 'sump' : s === t ? 'pump' : 'motor')
    b.cover(12.3 * s, 5.7 * t, 2.4, 2.2, 1.23, 0, s === t ? 'pump' : 'motor')
    b.cover(3.105 * s, 8.775 * t, 0.54, 5.1, 1, 3.35)
    b.deck(2.55 * s, 11.325 * t, 1.275, 2.25, 2.99, 'concrete')
    b.spawn(side, 38.4 * s, 3.33 * t, 33 * s, 8.25 * t)
    b.spawn(side, 36 * s, 15 * t, 34.5 * s, 21 * t)
    b.spawn(side, 34.5 * s, 24 * t, 27 * s, 22.5 * t)
    b.spawn(side, 27.9 * s, 24.75 * t, 27 * s, 13.5 * t)
    b.spawn(side, 26.475 * s, 19.725 * t, 27 * s, 11.25 * t)
    b.spawn('free', 15 * s, 24 * t, 4.5 * s, 24 * t)
  }
  b.spawn(side, 38.25 * s, 0, 36 * s, 6 * s)
  b.wall(17.625 * s, 1.875 * s, 3.9, 6, 3.5)
  b.wall(8.475 * s, -11.025 * s, 3, 6, 3.25)
  b.cover(7.05 * s, 2.1 * s, 1.5, 4.5, 1.17, 0, 'barrier')
  b.perch(0, 6 * s, 3.35)
}
b.pickup('launcher', 0, 0)
b.pickup('scout', 0, -9.225, 3.35)
b.pickup('shotgun', 0, 9.225, 3.35)
b.route(
  'lane',
  [-30, 0],
  [-28.5, 6.75],
  [-21, 6.75],
  [-18, 4.5],
  [-9, 1.275],
  [-4.8, 1.275],
  [0, 0],
  [4.8, -1.275],
  [9, -1.275],
  [18, -4.5],
  [21, -6.75],
  [28.5, -6.75],
  [30, 0],
)
b.route(
  'flank',
  [-27, 7.5],
  [-26.25, 14.25],
  [-12, 15.45],
  [-6.75, 17.25],
  [-6, 21],
  [-4.5, 25.5],
  [4.5, 25.5],
  [6, 21],
  [6.75, 17.25],
  [12, 15.45],
  [26.25, 14.25],
  [27, 7.5],
)
b.route(
  'flank',
  [-25.5, -7.5],
  [-22.5, -14.25],
  [-10.5, -15],
  [-6, -19.5],
  [-5.1, -25.5],
  [0, -25.5],
  [0, 25.5],
  [5.1, 25.5],
  [6, 19.5],
  [10.5, 15],
  [22.5, 14.25],
  [25.5, 7.5],
)
b.route('sight', [-22.5, -7.05], [0, -4.5], [22.5, -7.05])
b.route('sight', [-22.5, 7.05], [0, 4.5], [22.5, 7.05])
export default b.plan
