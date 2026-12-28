import { stronghold } from './stronghold.ts'

// North is up. The imperial road split around the collapsed aqueduct.
// Both side galleries are accessible from either end of the dry river.
const H = 2.25
const { wall, cover, deck, ramp, floor, pad, route, starts, gate, finish } = stronghold(
  {
    id: 'court',
    name: 'Sun Court',
    number: 'H2',
    halfX: 41.5,
    halfZ: 38.5,
    height: 12,
    light: 'oasis',
    base: 'gravel',
    accent: '#ffc259',
    description: 'Split canyon • South sanctuary',
    zones: { north: 'Aqueduct', south: 'Sanctuary', mid: 'Cistern', upper: 'Tombs' },
    tactic:
      'Peek over the south parapet. Check both cliff faces for ropes and scope glints. Reach the broken cistern for the launcher.',
  },
  [
    [0, 32],
    [2, 32],
    [2, 19],
    [12, 19],
    [12, 9],
    [19, 9],
    [19, 0],
    [40, 0],
    [40, 12],
    [37, 12],
    [37, 20],
    [42, 20],
    [42, 29],
    [50, 29],
    [50, 17],
    [55, 17],
    [55, 10],
    [64, 10],
    [64, 5],
    [77, 5],
    [77, 14],
    [83, 14],
    [83, 41],
    [77, 41],
    [77, 50],
    [69, 50],
    [69, 58],
    [62, 58],
    [62, 69],
    [56, 69],
    [56, 77],
    [19, 77],
    [19, 71],
    [12, 71],
    [12, 57],
    [6, 57],
    [6, 49],
    [0, 49],
  ],
  H,
  [
    [11, 39],
    [63, 45],
  ],
)

// Blue home. Blockers behind the canopy mask both rows of spawn positions.
// The middle slots allow a defender to cross between exits while screened.
deck([19, 58, 37, 19], false, 'concrete')
ramp([22, 50, 6, 8], 'S', 'concrete')
ramp([46, 50, 6, 8], 'S', 'concrete')
wall([22, 66, 12.2, 1.8], 3.6, 'ruin', H)
wall([39.8, 66, 12.2, 1.8], 3.6, 'ruin', H)
wall([35, 68, 4, 9], 4.15, 'ruin', H)
for (const x of [31.6, 42.4]) {
  wall([x - 0.86, 57.24, 1.72, 1.72], 8.86, 'obelisk')
  wall([x - 0.86, 67.9, 1.72, 1.72], 8.86, 'obelisk')
}
for (const x of [19, 53]) wall([x, 58, 3, 3], 6.3, 'ruin')
cover([34, 58, 6, 1], 1.02, 'altar', H)
// Split the sanctuary parapet beside each stair. A lone defender can
// duck out of both long sight lines without blocking the ramp centre.
cover([25.58, 58.08, 3.87, 1.15], 1.18, 'altar', H)
cover([44.68, 58.08, 3.74, 1.15], 1.18, 'altar', H)
cover([50, 62, 3, 1.4], 1.11, 'altar', H)
cover([21, 62, 3, 1.4], 1.11, 'altar', H)
wall([15, 54, 4, 5], 4.4, 'ruin')
wall([15, 62, 4, 5], 5, 'planter')
wall([56, 52, 3, 5], 5.7, 'ruin')

// Cistern and fallen lintels. Leave the south of the circle open.
floor([29, 35, 15, 13.5], 'concrete')
for (const [x, z, w, d] of [
  [28, 41, 3, 1.3],
  [32, 37, 2.5, 1.2],
  [39, 37, 2.6, 1.2],
  [41, 40, 2, 2],
])
  cover([x, z, w, d], 1.16, 'canal')
cover([38, 49, 4, 1.6], 1.04, 'ruin')
wall([24, 34, 3, 5], 4.6, 'ruin')
wall([41, 32, 5, 3], 5.3, 'ruin')
wall([45, 39, 4, 4], 3.3, 'planter')
wall([51, 29, 2, 5], 4.5, 'ruin')

// The aqueduct crosses the western channel. Raiders enter from behind a
// tall collapsed section instead of materialising in sight of the stairs.
wall([14, 14, 6, 3], 4.4, 'ruin')
wall([23.6, 9, 13.5, 4], 7.2, 'ruin')
wall([30, 17, 3, 7], 7.7, 'ruin')
wall([15.8, 20, 3.2, 2.45], 7.7, 'ruin')
wall([19, 20.45, 11, 2.1], 2.25, 'arcade', 5.4)
wall([7, 41, 4, 4], 4.2, 'planter')
cover([25, 14, 3, 1.5], 1.18, 'ruin')
cover([11, 27, 3, 1.6], 1.13, 'ruin')
cover([5.4, 23.1, 3.7, 1.38], 1.16, 'ruin')
wall([5.1, 29.2, 2.4, 2.4], 3.87, 'ruin')
cover([46.8, 32.5, 2.8, 1.3], 1.26, 'ruin')
cover([23, 29, 3, 1.5], 1.12, 'ruin')
cover([9, 35, 2, 3], 1.07, 'ruin')
cover([19, 47, 2, 1.4], 1.09, 'ruin')
deck([14, 31, 7, 8], false, 'concrete')
ramp([15, 23, 5, 8], 'S', 'concrete')
ramp([15, 39, 5, 8], 'N', 'concrete')
cover([19.94, 32, 1, 4], 1.07, 'altar', H)
wall([13.6, 33, 1.7, 1.7], 7.8, 'obelisk')

// East terrace. There is a shorter route through the colonnade and a
// sheltered ground-level hook around the outer tombs.
deck([54, 24, 9, 12], false, 'concrete')
ramp([55, 16, 6, 8], 'S', 'concrete')
ramp([55, 36, 6, 8], 'N', 'concrete')
wall([61.08, 14, 4.92, 6], 6.9, 'ruin')
wall([66, 14, 6, 3], 6.1, 'ruin')
wall([73, 22, 6, 3], 4.2, 'ruin')
wall([72, 32, 4, 5], 5.3, 'planter')
wall([64, 43, 5, 3], 3.9, 'ruin')
wall([61, 28, 1.85, 1.85], 8.8, 'obelisk')
cover([57.3, 32, 3.5, 1.3], 1.06, 'altar', H)
cover([65, 39, 3, 1.4], 1.1, 'ruin')
cover([72, 26, 2, 3], 1.06, 'ruin')
cover([62, 50, 3, 1.6], 1.1, 'altar')
pad('launcher', 34, 47.6)
pad('shotgun', 18, 52)
pad('scout', 55.8, 34, H)

starts(
  'blue',
  0,
  [20.65, 68.1],
  [
    [21, 71.1],
    [24.6, 71.1],
    [28, 71.1],
    [31.5, 71.1],
  ],
  H,
)
starts(
  'blue',
  0,
  [20.65, 68.1],
  [
    [21, 74.6],
    [24.8, 74.6],
    [28.4, 74.6],
    [32.1, 74.6],
  ],
  H,
)
starts(
  'blue',
  1,
  [53.8, 68.1],
  [
    [42.5, 71.1],
    [46, 71.1],
    [49.4, 71.1],
    [53, 71.1],
  ],
  H,
)
starts(
  'blue',
  1,
  [53.8, 68.1],
  [
    [41, 74.6],
    [45, 74.6],
    [49, 74.6],
    [53, 74.6],
  ],
  H,
)
starts(
  'red',
  0,
  [21, 9],
  [
    [26, 2],
    [30, 2],
    [34, 2],
    [38, 2],
    [26, 6],
    [30, 6],
    [34, 6],
    [38, 6],
  ],
)
starts(
  'red',
  1,
  [75, 15],
  [
    [65, 7],
    [69, 7],
    [73, 7],
    [65, 11],
    [69, 11],
    [73, 11],
    [56, 12],
  ],
)
route(
  'lane',
  [24, 5],
  [21, 7],
  [21, 14],
  [23, 19],
  [25, 26],
  [32, 30],
  [35, 36],
  [36, 43],
  [30, 48],
  [25, 51],
  [25, 60, H],
)
route(
  'lane',
  [71, 10],
  [74, 12],
  [74, 18.5],
  [68, 22],
  [67, 34],
  [63.5, 37],
  [62.5, 45],
  [57, 48],
  [49, 48],
  [49, 60, H],
)
route(
  'flank',
  [23, 19],
  [13, 19.8],
  [9, 26],
  [8, 34],
  [8, 39.5],
  [13, 40],
  [14, 44],
  [14, 48],
  [17, 50],
  [21, 52],
)
route('flank', [58, 15], [58, 24, H], [56, 28, H], [56, 36, H], [56, 45], [49, 48])
route('flank', [17, 23], [17, 31, H], [17, 39, H], [17, 47])
route('sight', [25, 59, H], [33, 34])
route('sight', [49, 59, H], [58, 35, H])

export default finish(
  [37, 62, H],
  [36, 43],
  [
    [28.03, 59.96, H],
    [47.15, 59.96, H],
  ],
  [
    gate(
      'Aqueduct',
      'stone',
      [21, 12],
      [24.5, 21.5, 11.89],
      [18, 34, H],
      [31, 36],
      [
        [22, 17],
        [25, 26],
        [33, 32],
        [36, 43],
        [25, 49],
        [25, 61, H],
      ],
      [
        [13, 20],
        [10, 30],
        [8, 39],
        [14, 44],
        [18, 51],
        [25, 61, H],
      ],
    ),
    gate(
      'Tomb gate',
      'stone',
      [74, 18],
      [69, 15.5, 5.99],
      [56, 30, H],
      [54, 45],
      [
        [68, 23],
        [67, 34],
        [63, 45],
        [50, 49],
        [49, 61, H],
      ],
      [
        [70, 12],
        [58, 15],
        [58, 25, H],
        [56, 34, H],
        [56, 45],
        [49, 61, H],
      ],
    ),
  ],
  p =>
    p.z > 18
      ? 'S|Sanctuary'
      : p.z < -19
        ? 'N|Aqueduct'
        : p.x < -19
          ? 'W|Dry river'
          : p.x > 10
            ? 'E|Tombs'
            : 'H2|Cistern',
)
