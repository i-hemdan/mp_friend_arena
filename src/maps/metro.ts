import { stronghold } from './stronghold.ts'

// The passenger and freight lines meet at right angles under the old clock.
// The west ticket hall owns both exits. The floor below the transfer bridge
// remains playable from the far platform through to the south staircase.
const H = 3.3
const { wall, cover, deck, ramp, floor, pad, route, starts, gate, finish } = stronghold(
  {
    id: 'metro',
    name: 'Last Stop',
    number: 'H1',
    halfX: 47.5,
    halfZ: 30.5,
    height: 11,
    light: 'station',
    base: 'concrete',
    accent: '#56ded1',
    description: 'Night station • West ticket hall',
    zones: { north: 'Platform', south: 'Freight', mid: 'Clock hall', upper: 'Tickets' },
    tactic:
      'Cover the platform from the west balcony. Watch the south train doors as the brakes squeal. Cut off the freight squad under the bridge.',
  },
  [
    [0, 6],
    [10, 6],
    [10, 0],
    [37, 0],
    [37, 4],
    [84, 4],
    [84, 0],
    [95, 0],
    [95, 27],
    [82, 27],
    [82, 34],
    [80, 34],
    [80, 53],
    [76, 53],
    [76, 61],
    [45, 61],
    [45, 54],
    [39, 54],
    [39, 41],
    [22, 41],
    [22, 38],
    [0, 38],
  ],
  H,
  [
    [38, 13],
    [52, 31],
  ],
)

// Screened ticket booths, newsstand and access ramps.
deck([0, 6, 18, 32])
ramp([18, 10, 10, 5], 'W')
ramp([18, 29, 10, 5], 'W')
wall([8, 9, 2, 8.4], 3.9, 'kiosk', H)
wall([8, 24, 2, 10.6], 3.9, 'kiosk', H)
wall([0, 20, 8.5, 2.5], 3.8, 'kiosk', H)
wall([16, 17, 4, 8], 3.65, 'kiosk', H)
wall([18, 17, 2, 8], H, 'pier')
for (const [z, d] of [
  [6, 3.9],
  [15, 2],
  [25, 4],
  [34, 4],
])
  cover([17.5, z, 0.5, d], 1.09, 'balustrade', H)
wall([20, 5, 5, 2.5], 3.5, 'cabinet')
wall([24, 21, 5, 4], 3.55, 'kiosk')
wall([29, 35, 6, 3], 3.8, 'kiosk')
cover([25, 17, 4, 1.4], 1.17, 'seat')

// Train bodies stay at carriage scale. A break between coupled sets creates
// a long flank around the platform and two ways into the clock hall.
floor([26, 4.95, 57, 4.5], 'metal')
for (const x of [27, 43, 59]) wall([x, 5.4, 13.25, 3.6], 3.62, 'carriage')
wall([32, 18, 3.7, 6], 3.55, 'kiosk')
wall([47, 12, 4, 3], 3.3, 'cabinet')
for (const x of [38, 53, 66, 75]) wall([x, 10.4, 1.28, 1.28], 10.7, 'pier')
cover([36.8, 25, 1.4, 3.5], 1.15, 'seat')
cover([45, 16, 3.5, 1.4], 1.18, 'seat')
cover([48, 24, 4, 1.5], 1.16, 'seat')
cover([56, 13, 4, 1.5], 1.2, 'cases')
cover([63, 18, 4, 1.5], 1.17, 'seat')
wall([69, 18, 4, 6], 3.6, 'kiosk')
cover([75, 20, 3, 1.5], 1.21, 'cases')
wall([78, 8, 2.5, 3], 3.7, 'cabinet')
wall([83, 4, 2.5, 10], 5.4, 'kiosk')
wall([84, 18, 6, 4], 3.75, 'kiosk')
wall([71, 30, 5, 3], 4.3, 'kiosk')

// Transfer line. Both a ramp-to-ramp route and a level baggage underpass.
deck([40, 31, 11, 6], true, 'metal')
ramp([41, 21, 6, 10], 'S')
ramp([41, 37, 6, 10], 'N')
for (const x of [40.1, 49.4]) for (const z of [31.05, 35.85]) wall([x, z, 1.04, 1.1], H - 0.36, 'pier')
for (const x of [40, 50.55]) cover([x, 31, 0.45, 6], 1.05, 'balustrade', H)
wall([55, 22, 11, 6], 4.2, 'kiosk')
wall([55, 34, 9, 3], 4.4, 'kiosk')
cover([52, 35, 1.5, 2], 1.2, 'cases')
wall([39.5, 47.5, 2.5, 4], 3.48, 'cabinet')
floor([63.55, 34, 4.5, 27], 'metal')
// The service train passes through this reserved track. The low bed
// stays in the static map. Car bodies only occlude while present.
wall([64, 34, 3.6, 27], 0.59, 'track')
wall([74, 37, 3.8, 5], 3.3, 'kiosk')
cover([71, 46.5, 4.6, 1.36], 1.22, 'cases')
cover([69.4, 54.5, 3, 1.3], 1.09, 'seat')
cover([51, 38, 4, 1.3], 1.15, 'cases')
cover([59, 39, 3.8, 1.5], 1.18, 'cases')
cover([47, 43, 3.5, 1.3], 1.1, 'cases')
cover([68.5, 41, 2.5, 2], 1.15, 'cases')
wall([48, 50, 13, 3.5], 4.8, 'kiosk')

pad('launcher', 41, 16)
pad('shotgun', 49, 30)
pad('scout', 12.3, 12, H)
for (const x of [1.9, 5.5]) {
  starts(
    'blue',
    0,
    [7.9, 8.1],
    [
      [x, 9],
      [x, 12.3],
    ],
    H,
  )
  starts(
    'blue',
    0,
    [8, 18.45],
    [
      [x, 15.6],
      [x, 18.9],
    ],
    H,
  )
  starts('blue', 1, [8, 23.55], [[x, 24.2]], H)
  starts('blue', 1, [8, 23.1], [[x, 27.6]], H)
  starts('blue', 1, [8, 36.25], [[x, 31]], H)
  starts('blue', 1, [8, 35.5], [[x, 34.4]], H)
}
starts(
  'red',
  0,
  [89, 16],
  [
    [87, 2],
    [90.3, 2],
    [93.6, 2],
    [87, 5.5],
    [90.3, 5.5],
    [93.6, 5.5],
    [87, 9],
    [91, 9],
  ],
)
starts(
  'red',
  1,
  [62.5, 55.5],
  [
    [48, 55],
    [51.5, 55],
    [55, 55],
    [58.5, 55],
    [48, 58.6],
    [51.5, 58.6],
    [55, 58.6],
    [58.5, 58.6],
  ],
)
route(
  'lane',
  [90, 9],
  [90, 15],
  [84, 16],
  [77, 15],
  [65, 15],
  [59, 19],
  [47, 19],
  [39, 20],
  [37, 17],
  [32, 14],
  [28, 12],
  [16, 12, H],
)
route(
  'lane',
  [59, 56],
  [62.5, 55],
  [62.5, 48],
  [53, 43],
  [48, 47.5],
  [43.5, 48.5],
  [43.5, 37, H],
  [43.5, 31, H],
  [43.5, 21],
  [39, 20],
  [39.6, 24],
  [39.5, 29],
  [37, 31],
  [28, 31],
  [16, 31, H],
)
route('flank', [77, 15], [80, 20], [80, 25], [70, 27], [67, 31], [55, 31], [49, 34], [36, 34], [28, 31])
route('flank', [41.5, 6], [41.5, 12], [39, 20])
route('sight', [17, 13, H], [45, 13])
route('sight', [17, 31, H], [38, 31])

export default finish(
  [13, 21, H],
  [39, 20],
  [
    [16.8, 12, H],
    [16.8, 31, H],
  ],
  [
    gate(
      'East platform',
      'train',
      [89, 15],
      [84.25, 9, 5.4],
      [57, 17],
      [45, 19],
      [
        [80, 15],
        [65, 15],
        [56, 19],
        [39, 20],
        [31, 14],
        [16, 12, H],
      ],
      [
        [80, 24],
        [69, 27],
        [67, 31],
        [55, 31],
        [46, 34],
        [33, 31],
        [16, 31, H],
      ],
    ),
    gate(
      'Freight',
      'train',
      [62.5, 55],
      [54, 51.75, 4.8],
      [43.5, 32, H],
      [39, 27],
      [
        [62.5, 48],
        [53, 43],
        [43.5, 48.5],
        [43.5, 33, H],
        [43.5, 21],
        [37, 15],
        [16, 12, H],
      ],
      [
        [62.5, 47],
        [55, 43],
        [51, 41],
        [48, 34],
        [37, 33],
        [30, 31],
        [16, 31, H],
      ],
    ),
  ],
  p =>
    p.x < -28
      ? 'W|Tickets'
      : p.z > 9
        ? 'S|Freight'
        : p.z > 0 && p.x > -9 && p.x < 7
          ? p.y > 2
            ? '↑|Transfer'
            : '↓|Baggage'
          : p.x > 9 || p.z < -17
            ? 'E|Platform'
            : 'H1|Clock hall',
)
