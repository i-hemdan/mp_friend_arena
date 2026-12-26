import { blueprint, point } from './plan.ts'

const b = blueprint({
  id: 'vault',
  name: 'The Vault',
  number: '01',
  halfX: 27,
  halfZ: 21,
  height: 4.6,
  light: 'interior',
  base: 'concrete',
  accent: '#ff852b',
  description: 'Breached vault • Single floor',
  flanks: [point(0, -15), point(0, 15.15)],
  zones: { north: 'Stacks', south: 'Aisle', mid: 'Crossing' },
  tactic:
    'The breached vault overlooks the Pump in the north stacks. Watch its only exit, cut through the centre for GL2 or hold the long south aisle.',
})

// The old bunker, rotated to put the opposing flags west and east. The
// doubled central columns leave a risky opening for the GL2.
b.floor(0, 0, 22.5, 7.5, 'metal')
b.floor(0, -15.75, 21, 10.5, 'wood')
for (const s of [-1, 1]) {
  const side = s < 0 ? 'blue' : 'red'
  b.base(side, 18.45 * s, 0)
  b.wall(15 * s, 0, 2.1, 7.5)
  b.wall(21 * s, 0, 3, 2.25, 2.45) // backstop just behind the flag
  for (const t of [-1, 1]) {
    b.wall(7.5 * s, 9 * t, 9, 1.95)
    b.wall(19.05 * s, 12.3 * t, 1.95, 8.1)
    b.wall(14.58 * s, 18.45 * t, 2.46, 5.1)
    b.wall(23.28 * s, 8.1 * t, 3.84, 1.5, 2.65)
    b.cover(10.95 * s, 5.1 * t, 1.5, 1.4, 1.18, 0, 'trolley')
    b.spawn(side, 24.825 * s, 2.97 * t, 18.6 * s, 4.8 * t)
    b.spawn(side, 24.3 * s, 12.225 * t, 21.825 * s, 18 * t)
    b.spawn(side, 24.825 * s, 17.955 * t, 17.7 * s, 18.3 * t)
    b.spawn(side, 16.8 * s, 18.45 * t, 17.1 * s, 10.5 * t)
  }
  b.spawn(side, 25.125 * s, 0, 21 * s, 4.5 * s)
  b.wall(4.8 * s, -3.45 * s, 2.625, 3.825)
  b.cover(4.8 * s, -0.9125 * s, 2.625, 1.25, 1.14, 0, 'counter')
  b.cover(7.5 * s, -15.75, 2.576, 3.75, 2.45, 0, 'cabinet')
  // Recess the strongroom into the north stacks, keeping the Pump lane open.
  b.wall(5.36 * s, -19.15, 0.52, 3.7, 4.6, 'strongroom')
  b.wall(3.61 * s, -17, 4.02, 0.6, 4.6, 'strongroom')
  b.cover(10.275 * s, 12.15, 2.016, 3.45, 2.3, 0, 'shelves')
  b.cover(3.3 * s, 17.325, 2, 1.8, 0.85, 0, 'trolley')
  b.spawn('free', 11.7 * s, -18.75, 3 * s, -18.75)
  b.spawn('free', 11.175 * s, 18.9, 3 * s, 18.9)
}
b.lintel(0, -17, 3.2, 0.6, 3.38, 4.6, 'strongroom')
b.wall(3.76, -16.36, 3.82, 0.68, 3.82, 'strongroom')
b.cover(0, -20.42, 3.6, 1.16, 1.25, 0, 'bullion')
b.cover(-3.88, -16.19, 1.86, 1.02, 0.84, 0, 'overturned')
b.floor(0, -19, 10.2, 4, 'metal')
b.pickup('launcher', 0, 0)
b.pickup('shotgun', 0, -15)
b.pickup('scout', 0, 15.15)
b.route(
  'lane',
  [-18.45, 0],
  [-17.4, 4.8],
  [-13.5, 6.9],
  [-7.5, 6.9],
  [-1.5, 5.7],
  [0, 0],
  [1.5, -5.7],
  [7.5, -6.9],
  [13.5, -6.9],
  [17.4, -4.8],
  [18.45, 0],
)
b.route('flank', [-17.25, -6], [-15, -12.3], [-4.5, -12.3], [0, -15], [4.5, -12.3], [15, -12.3], [17.25, -6])
b.route('flank', [-15, 6], [-13.35, 15.3], [-10.5, 15.3], [10.5, 15.3], [13.35, 15.3], [15, 6])
b.route('sight', [-18, 14.85], [18, 14.85])
b.route('sight', [-13.5, 0], [13.5, 0])
// Corners at the ends of the aisle are flat defensive positions.
b.perch(-14.7, 14.85, 0)
b.perch(14.7, 14.85, 0)
export default b.plan
