import test from 'node:test'
import assert from 'node:assert/strict'
import { armRaider } from '../src/holdout.ts'
import { transport, landing } from '../src/insertions.ts'
import { snapshot, readSnapshot } from '../src/snapshot.ts'
import { game } from './common.ts'

// The transport represents absent array fields as nil and doesn't preserve
// object keys assigned undefined. Exercise both without a PeerJS connection.
const wire = <T>(value: T): T => JSON.parse(JSON.stringify(value))

test('a guest can begin with one crowded snapshot, including zeroes, passengers and guns', () => {
  const m = game('holdout', 'metro', 6)
  const s = m.state,
    [p, q, r] = s.players
  p.overshield = 0
  p.scavenged = { at: 5.8, key: 'scout', rounds: 3 }
  p.lean = -0.43
  p.rise = 0.32
  q.climb = { from: { x: 1, y: 0, z: 2 }, to: { x: 1, y: 0, z: 0 }, top: 1.23, elapsed: 0.4, duration: 0.5 }
  armRaider(r, 'heavy', 4, {
    role: 'heavy',
    squad: 700,
    rank: 'regular',
    shieldBearer: true,
    lane: 1,
    flank: false,
  })
  const train = (s.wave!.transport = transport('metro', 7, 1, 3, 0))
  const { ride, start } = landing(train, train.points[0], train.open)
  s.time = train.open
  Object.assign(r, { x: start.x, y: start.y, z: start.z, team: 'red', bot: true })
  r.raider!.ride = ride
  s.drops = [
    {
      x: 0,
      y: 0,
      z: 1,
      id: 1,
      key: 'scout',
      time: 3,
      yaw: 0.4,
      spin: 1,
      rounds: 3,
      normal: { x: 0, y: 1, z: 0 },
    },
    { x: 2, y: 0.75, z: 3, id: 2, key: 'shotgun', time: 5.9, yaw: 0.7, spin: -1, rounds: 0 },
  ]
  const frame = wire(snapshot(s))
  assert.deepEqual(readSnapshot(frame), wire(s))
  assert.ok(JSON.stringify(frame).length < JSON.stringify(s).length * 0.66)
  s.drops.shift()
  delete r.raider!.ride
  p.overshield = 100
  const next = readSnapshot(wire(snapshot(s)))
  assert.deepEqual(next, wire(s))
  assert.equal(next.players[2].overshield, undefined)
  assert.equal(next.players[2].raider!.ride, undefined)
  assert.equal(readSnapshot(frame).players[0].overshield, 0)
})

test('a competitive rematch needs no previous player, loadout, flag or pickup state', () => {
  for (const mode of ['ffa', 'tdm', 'ctf'] as const) {
    const s = game(mode, 'vault').state
    const p = s.players[0]
    p.preference = 'blue'
    p.active = 1
    p.slots[1].ammo = 0
    p.slide = 0.19
    if (mode === 'ctf') s.flags.red.carrier = p.id
    const replica = readSnapshot(wire(snapshot(s)))
    assert.deepEqual(replica, wire(s))
    assert.equal(replica.players[0].overshield, undefined)
    assert.equal(replica.players[0].raider, undefined)
  }
})
