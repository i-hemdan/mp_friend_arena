import { blueprint, point } from './plan.ts'

const b = blueprint({
  id: 'vault',
  name: 'The Vault',
  number: '01',
  halfX: 18,
  halfZ: 14,
  height: 4.6,
  light: 'interior',
  base: 'concrete',
  accent: '#ff852b',
  description: 'Close quarters • Single floor',
  flanks: [point(0, -10), point(0, 10.1)],
  zones: { north: 'Stacks', south: 'Aisle', mid: 'Crossing' },
  tactic:
    'Cross the centre for GL2, cut through the north stacks with a Pump or watch the long south aisle. Both flag rooms have two side exits.',
})

// The old bunker, rotated to put the opposing flags west and east. The
// doubled central columns leave a risky opening for the GL2.
b.floor(0, 0, 15, 5, 'metal')
b.floor(0, -10.5, 14, 7, 'wood')
for (const s of [-1, 1]) {
  const side = s < 0 ? 'blue' : 'red'
  b.base(side, 12.3 * s, 0)
  b.wall(10 * s, 0, 1.4, 5)
  b.wall(14 * s, 0, 2, 1.5, 2.45) // backstop just behind the flag
  for (const t of [-1, 1]) {
    b.wall(5 * s, 6 * t, 6, 1.3)
    b.wall(12.7 * s, 8.2 * t, 1.3, 5.4)
    b.wall(9.72 * s, 12.3 * t, 1.64, 3.4)
    b.wall(15.52 * s, 5.4 * t, 2.56, 1, 2.65)
    b.cover(7.3 * s, 3.4 * t, 1.5, 1.4, 1.18, 0, 'trolley')
    b.spawn(side, 16.55 * s, 1.98 * t, 12.4 * s, 3.2 * t)
    b.spawn(side, 16.2 * s, 8.15 * t, 14.55 * s, 12 * t)
    b.spawn(side, 16.55 * s, 11.97 * t, 11.8 * s, 12.2 * t)
    b.spawn(side, 11.2 * s, 12.3 * t, 11.4 * s, 7 * t)
  }
  b.spawn(side, 16.75 * s, 0, 14 * s, 3 * s)
  b.wall(3.2 * s, -2.3 * s, 1.75, 2.55)
  b.cover(3.2 * s, -0.37 * s, 1.75, 1.25, 1.14, 0, 'counter')
  b.cover(5 * s, -10.5, 2.3, 2.5, 2.45, 0, 'cabinet')
  // Cash counters meet the stacks and leave the vault door unobstructed.
  b.cover(3.05 * s, -13, 1.6, 2, 1.14, 0, 'counter')
  b.cover(6.85 * s, 8.1, 1.8, 2.3, 2.3, 0, 'shelves')
  b.cover(2.2 * s, 11.55, 2, 1.8, 0.85, 0, 'trolley')
  b.spawn('free', 7.8 * s, -12.5, 2 * s, -12.5)
  b.spawn('free', 7.45 * s, 12.6, 2 * s, 12.6)
}
b.pickup('launcher', 0, 0)
b.pickup('shotgun', 0, -10)
b.pickup('scout', 0, 10.1)
b.route(
  'lane',
  [-12.3, 0],
  [-11.6, 3.2],
  [-9, 4.6],
  [-5, 4.6],
  [-1, 3.8],
  [0, 0],
  [1, -3.8],
  [5, -4.6],
  [9, -4.6],
  [11.6, -3.2],
  [12.3, 0],
)
b.route('flank', [-11.5, -4], [-10, -8.2], [-3, -8.2], [0, -10], [3, -8.2], [10, -8.2], [11.5, -4])
b.route('flank', [-10, 4], [-8.9, 10.2], [-7, 10.2], [7, 10.2], [8.9, 10.2], [10, 4])
b.route('sight', [-12, 9.9], [12, 9.9])
b.route('sight', [-9, 0], [9, 0])
// Corners at the ends of the aisle are flat defensive positions.
b.perch(-9.8, 9.9, 0)
b.perch(9.8, 9.9, 0)
export default b.plan
