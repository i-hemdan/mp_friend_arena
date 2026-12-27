import { blueprint, point } from './plan.ts'

const b = blueprint({
  id: 'metro',
  name: 'Last Stop',
  number: 'H1',
  holdout: true,
  halfX: 29.5,
  halfZ: 18.5,
  height: 10,
  light: 'station',
  base: 'concrete',
  accent: '#56ded1',
  description: 'Night train • Long platform lanes',
  flanks: [point(-4, -16), point(4, 16)],
  zones: { north: 'Inbound', south: 'Outbound', mid: 'Platform', upper: 'Mezzanine' },
  tactic:
    'The mezzanine looks down both platforms. Listen for raiders coming through gaps in the trains, especially behind the ticket office.',
})
// The two stopped trains are staggered. The baggage lanes behind them
// reconnect via different doors, so the squad has to watch both shoulders.
const level = 3.3
b.base('blue', -18, 0, level)
b.base('red', 26, 0)
b.deck(-18.5, 0, 7, 19, level, 'concrete', true)
b.cover(-15.3, 0, 0.55, 7.8, 1.08, level, 'balustrade')
b.cover(-21.7, 0, 0.55, 11.8, 1.08, level, 'balustrade')
b.wall(-10, 0, 4.4, 5.7, 3.55, 'kiosk')
b.wall(17, 0, 4, 5, 3.55, 'kiosk')
b.cover(5, 0, 3.5, 1.38, 1.22, 0, 'seat')
for (const s of [-1, 1]) {
  b.ramp(-10, s * 7, 10, 4, 'W', level, 'metal')
  b.wall(-19.8, 6 * s, 1.35, 1.35, level - 0.36, 'pier')
  b.perch(-17, s * 5, level)
  b.floor(0, 12.7 * s, 59, 4.3, 'metal')
  for (const x of [-7.75, 7.75]) b.wall(x + s * 4, 12.7 * s, 13.25, 3.6, 3.62, 'carriage')
  for (const x of [-3, 6, 15, 24]) b.wall(x, 4.1 * s, 1.24, 1.24, 8, 'pier')
  b.cover(10.7, 4.1 * s, 3.6, 1.28, 1.22, 0, 'seat')
  b.cover(1.6, 8.25 * s, 3.2, 1.52, 1.22, 0, 'seat')
  b.wall(20.6, s * 7.8, 1.4, 2.75, 2.7, 'cabinet')
  b.wall(-25, s * 8.6, 1.4, 2.8, 2.7, 'cabinet')
  b.cover(-23.5, s * 2.8, 1.45, 3.1, 1.2, 0, 'cases')
  b.spawn('blue', -18, s * 5, -3, s * 5.8, level)
  b.spawn('blue', -19, s * 2, 0, s * 3, level)
  b.spawn('blue', -15, s * 3, 2, s * 5.7)
  b.spawn('blue', -9, s * 4, 0, s * 5)
  b.spawn('blue', -4, s * 8, 8, s * 6)
  b.spawn('blue', 2, s * 4, 0, -s * 4)
  b.spawn('blue', 9, s * 8, 15, s * 7)
  b.spawn('blue', 11, s * 1.65, 0, s * 1.65)
  for (const x of [-27, 27]) {
    b.spawn('red', x, s * 3, x, s * 9)
    b.spawn('red', x, s * 11, x, s * 3)
    b.spawn('red', x, s * 16, 0, s * 16)
  }
  for (const x of [-14, -5, 5, 14]) b.spawn('red', x, s * 16.5, 0, s * 16.5)
  b.route('flank', [-24, s * 5], [-27, s * 7], [-27, s * 16], [26, s * 16], [26, s * 6])
  b.route('lane', [-18, s * 7, level], [-15, s * 7, level], [-5, s * 7], [0, s * 6.3], [18, s * 6.3])
  b.route('sight', [-17, s * 6, level], [18, s * 6])
}
b.spawn('blue', -4, 0, 10, 0)
b.spawn('blue', -19, 0, -8, 0)
b.pickup('scout', -17.5, 0, level)
b.pickup('shotgun', -5.7, 0)
b.pickup('launcher', 13, -7.8)
export default b.plan
