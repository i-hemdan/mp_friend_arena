import { stronghold } from './stronghold.ts'

const H = 3.45
const outline: [number, number][] = [
  [0, 25],
  [6, 25],
  [6, 12],
  [16, 12],
  [16, 5],
  [23, 5],
  [23, 0],
  [50, 0],
  [50, 6],
  [57, 6],
  [57, 12],
  [67, 12],
  [67, 20],
  [73, 20],
  [73, 40],
  [71, 40],
  [71, 55],
  [73, 55],
  [73, 62],
  [68, 62],
  [68, 73],
  [49, 73],
  [49, 57],
  [46, 57],
  [46, 46],
  [27, 46],
  [27, 68],
  [30, 68],
  [30, 85],
  [7, 85],
  [7, 77],
  [3, 77],
  [3, 55],
  [0, 55],
]
const { wall, cover, deck, ramp, pad, route, starts, gate, finish, box, water } = stronghold(
  {
    id: 'storm',
    name: 'Stormwatch',
    number: 'H3',
    halfX: 36.5,
    halfZ: 42.5,
    height: 12,
    light: 'squall',
    base: 'metal',
    accent: '#82beff',
    description: 'Rescue platform • North hangar',
    zones: { north: 'Hangar', south: 'Freight', mid: 'Apron', upper: 'Crossbridge' },
    tactic:
      'Defend the north hangar. Watch the east ladders for boats and the west pier for air assaults. Cross the high bridge for the launcher.',
  },
  outline,
  H,
  [
    [10, 35],
    [63, 35],
  ],
)

// Continuous outside guard and the fingers of the pier below the bridge.
// At deck height, the water is a hard limit to movement, never a hidden floor.
water.push(box([27, 31, 19, 15]))
for (let i = 0; i < outline.length; i++) {
  const [x, z] = outline[i],
    [u, v] = outline[(i + 1) % outline.length]
  const w = Math.abs(u - x),
    d = Math.abs(v - z)
  const closed = Math.min(x, u) >= 16 && Math.max(x, u) <= 57 && Math.max(z, v) <= 12
  if (x === 71 && u === 71) {
    for (const [a, b] of [
      [40, 42.85],
      [44.15, 46.35],
      [47.65, 49.85],
      [51.15, 55],
    ])
      wall([70.92, a, 0.16, b - a], 1.22, 'rail')
  } else wall([Math.min(x, u) - 0.08, Math.min(z, v) - 0.08, w + 0.16, d + 0.16], closed ? 6.1 : 1.22, 'rail')
}
cover([26.92, 30.92, 19.16, 0.16], 1.22, 'rail')
for (const x of [27, 46]) cover([x - 0.08, 31, 0.16, 15], 1.22, 'rail')

// Sheltered two-bay rescue station. The stand has an accessible apron
// behind the helicopter. Crouching clears the underside of the boom.
wall([35, 0, 3, 5], 6.1, 'hangar')
wall([22, 9, 12, 2], 4.85, 'hangar')
wall([39, 9, 14, 2], 4.85, 'hangar')
for (const x of [16, 54]) wall([x, 12, 3, 5], 6.1, 'hangar')
wall([34, 11, 5, 3], 6.1, 'hangar')
wall([16, 6, 41, 11], 0.61, 'hangar', 6.1)
wall([16, 5, 7, 1], 0.61, 'hangar', 6.1)
wall([23, 0, 27, 6], 0.61, 'hangar', 6.1)
wall([30.5, 19.07, 6.8, 2.86], 3.08, 'airframe')
wall([37.3, 20.04, 4.9, 0.92], 1.08, 'airframe', 1.28)
wall([42.2, 20.105, 1.1, 0.79], 3.03, 'airframe')
cover([22, 18, 4, 1.5], 1.17, 'cases')
cover([47, 18, 4, 1.5], 1.2, 'cases')

// The bridge over the cut has two ways on and off at either end.
for (const x of [16, 50]) {
  deck([x, 32, 8, 15])
  ramp([x, 22, 8, 10], 'S')
  ramp([x, 47, 8, 10], 'N')
}
deck([24, 40, 26, 6], true)
for (const z of [40, 45.82]) cover([24, z, 26, 0.18], 1.22, 'rail', H)
cover([27, 40.19, 4, 1], 1.28, 'bulkhead', H)
cover([42, 44.8, 3.5, 1], 1.27, 'bulkhead', H)
cover([17, 35, 1, 3], 1.12, 'bulkhead', H)
cover([21, 46, 2.7, 1], 1.16, 'bulkhead', H)
cover([50.6, 34, 1, 4], 1.1, 'bulkhead', H)
cover([54, 46, 3, 1], 1.18, 'bulkhead', H)

// Freight line. Taller stacked units break up the long outside walk.
wall([9, 18, 4, 7], 4.9, 'freight')
wall([4, 29, 7, 3], 2.6, 'freight')
cover([13, 27, 1, 3], 1.19, 'cases')
wall([5, 40, 4, 9], 5.16, 'freight')
wall([11, 36, 2, 4], 3.15, 'diesel')
wall([12, 48, 2, 6], 2.59, 'freight')
wall([9, 58, 6, 3], 2.56, 'freight')
wall([20, 62, 4, 6], 3.4, 'diesel')
wall([14.5, 70, 2.5, 2], 3.2, 'diesel')
wall([12.5, 74, 15.6, 3], 5.16, 'freight')
cover([6, 51, 4, 1.5], 1.16, 'cases')
cover([7, 63, 4, 1.7], 1.16, 'cases')
cover([17, 69, 3.5, 1.4], 1.09, 'cases')

// More frequent turns on the short boarding dock.
wall([61, 17, 5, 5], 4.7, 'hangar')
wall([60, 26, 3, 7], 2.58, 'freight')
wall([65, 34, 5, 4], 3.21, 'diesel')
wall([61, 42, 4, 6], 2.56, 'freight')
wall([61.5, 52, 6.5, 3], 5.12, 'freight')
wall([49.2, 60, 12.2, 4], 5.12, 'freight')
wall([66, 61, 2, 5], 2.55, 'freight')
cover([63, 38.2, 4, 1.3], 1.16, 'cases')
cover([67, 45, 2, 3], 1.18, 'cases')
cover([54, 57.4, 3, 1.4], 1.14, 'cases')
cover([53, 65, 2, 1.2], 1.19, 'cases')

pad('launcher', 31.7, 43, H)
pad('shotgun', 49, 25)
pad('scout', 21.5, 35, H)
starts(
  'blue',
  0,
  [23.57, 5.9],
  [
    [24.5, 1.8],
    [27.8, 1.8],
    [31.1, 1.8],
    [34.3, 1.8],
  ],
)
starts(
  'blue',
  0,
  [20.2, 8.3],
  [
    [24.5, 5.4],
    [27.8, 5.4],
    [31.1, 5.4],
    [34.3, 5.4],
  ],
)
starts(
  'blue',
  1,
  [49.55, 6.65],
  [
    [39, 1.8],
    [42.3, 1.8],
    [45.6, 1.8],
    [48.9, 1.8],
  ],
)
starts(
  'blue',
  1,
  [54.5, 8.3],
  [
    [39, 6.65],
    [42.3, 6.65],
    [45.6, 6.65],
    [48.9, 6.65],
  ],
)
starts(
  'red',
  0,
  [10, 77],
  [
    [14, 79],
    [17.5, 79],
    [21, 79],
    [24.5, 79],
    [14, 82.6],
    [17.5, 82.6],
    [21, 82.6],
    [24.5, 82.6],
  ],
)
starts(
  'red',
  1,
  [63, 61],
  [
    [54, 67],
    [57.4, 67],
    [60.8, 67],
    [64.2, 67],
    [54, 70.6],
    [57.4, 70.6],
    [60.8, 70.6],
    [64.2, 70.6],
  ],
)
route(
  'lane',
  [15, 80],
  [10, 78],
  [10, 73],
  [15, 66],
  [18, 59],
  [19, 57],
  [19, 47, H],
  [20, 43, H],
  [20, 32, H],
  [20, 22],
  [22, 14],
)
route(
  'lane',
  [59, 68],
  [64, 67],
  [64, 59],
  [59, 57.5],
  [59, 49],
  [58.8, 41],
  [59, 35],
  [59, 21],
  [53, 21],
  [51, 14],
)
route(
  'flank',
  [15, 66],
  [11, 67],
  [5, 66],
  [5, 58],
  [5, 54],
  [4, 50],
  [3, 45],
  [3, 37],
  [9, 35],
  [14.8, 33],
  [14.8, 21],
  [20, 21],
)
route('flank', [52, 58], [52, 57], [52, 47, H], [54, 43, H], [54, 32, H], [54, 22], [53, 21])
route('flank', [20, 43, H], [36.5, 43, H], [54, 43, H])
route('sight', [20, 43, H], [54, 43, H])
route('sight', [20, 33, H], [20, 22])
route('sight', [54, 33, H], [54, 22])

export default finish(
  [29, 14],
  [36.5, 43, H],
  [
    [20, 16],
    [53, 16],
  ],
  [
    gate(
      'Freight lift',
      'lift',
      [10, 75],
      [19.2, 85.07, 12.0],
      [20, 37, H],
      [19, 42, H],
      [
        [11, 73],
        [16, 66],
        [19, 59],
        [19, 45, H],
        [20, 33, H],
        [20, 21],
        [23, 14],
      ],
      [
        [10, 71],
        [6, 65],
        [4, 54],
        [3, 38],
        [15, 34],
        [15, 25],
        [20, 15],
      ],
    ),
    gate(
      'Boarding dock',
      'boat',
      [64, 67],
      [55, 62, 5.09],
      [54, 38, H],
      [54, 43, H],
      [
        [64, 59],
        [59, 57],
        [59, 43],
        [59, 33],
        [59, 23],
        [53, 21],
        [52, 14],
      ],
      [
        [63, 58],
        [58.8, 56],
        [53, 54, 1.035],
        [53, 44, H],
        [54, 33, H],
        [54, 22],
        [52, 14],
      ],
    ),
  ],
  p =>
    p.z < -24
      ? 'N|Hangar'
      : p.z < -12
        ? 'N|Apron'
        : p.y > 2
          ? '↑|Crossbridge'
          : p.x < 0
            ? 'W|Freight'
            : 'E|Boarding dock',
)
