import test from 'node:test'
import assert from 'node:assert/strict'
import { inventory } from '../src/arsenal.ts'
import { armRaider } from '../src/holdout.ts'
import { collisionPlan, landing, Railway, transport } from '../src/insertions.ts'
import { command } from '../src/protocol.ts'
import { equip, idle, weaponOf, type Drop } from '../src/rules.ts'
import { dropLifetime, nearbyDrop, Salvage } from '../src/salvage.ts'
import { advance, dt, game, input, place } from './common.ts'

const gun = (id: number, x: number, key: Drop['key'] = 'shotgun'): Drop => ({
  id,
  key,
  x,
  y: 0.064,
  z: 0,
  time: -1,
  yaw: 0,
  spin: 1,
  rounds: 4,
})
for (const mode of ['ffa', 'tdm', 'ctf', 'holdout'] as const) {
  test(mode + ' leaves the gun in hand with the right ammo after a lethal shot', () => {
    const m = game(mode, mode === 'holdout' ? 'court' : 'vault')
    const s = m.state,
      [p, victim] = s.players
    const a = m.plan.spawns[0]
    place(victim, a.x, a.z, a.y)
    place(p, a.x, a.z + 0.82, a.y)
    if (s.wave) {
      armRaider(victim, 'marksman', 1)
      victim.team = 'red'
      victim.slots[0].ammo = 1
    } else {
      victim.active = 1
      victim.slots[1] = { key: 'shotgun', ammo: 3, reserve: 5 }
    }
    victim.hp = 1
    input(m, p, { shoot: true })
    m.tick(dt)
    input(m, p)
    assert.equal(victim.hp, 0)
    assert.equal(s.drops.length, 1)
    const d = s.drops[0]
    assert.equal(d.key, s.wave ? 'scout' : 'shotgun')
    assert.equal(d.rounds, s.wave ? 3 : 8)
    advance(m, 3.25)
    assert.equal(s.drops[0], d)
    assert.ok(d.normal)
    place(p, d.x, d.z, d.y - 0.064)
    const replica = structuredClone(s)
    const request = command({
      ...idle(),
      pickup: true,
      pickupId: nearbyDrop(replica, replica.players[0])?.id,
    })!
    assert.equal(request.pickupId, d.id)
    m.input(p.id, request)
    m.tick(dt)
    assert.equal(s.drops.length, 0)
    assert.deepEqual(
      weaponOf(p),
      s.wave ? { key: 'scout', ammo: 3, reserve: 0 } : { key: 'shotgun', ammo: 6, reserve: 2 },
    )
  })
}
test('two requests for a single drop cannot spend a pad charge or take a different weapon', () => {
  const m = game(),
    s = m.state,
    [a, b] = s.players
  for (const p of [a, b]) place(p, 0, 0)
  const first = gun(17, -0.64)
  s.drops.push(first, gun(18, 0.64, 'scout'))
  for (const p of [a, b]) {
    m.input(p.id, command({ ...idle(), pickup: true, pickupId: first.id })!)
    m.input(p.id, idle())
  }
  m.tick(dt)
  assert.equal(weaponOf(a).key, 'shotgun')
  assert.deepEqual(b.slots, [equip('rifle'), equip('pistol')])
  assert.equal(b.pickupCount, 0)
  assert.equal(s.pads[0].remaining, 0)
  assert.equal(s.drops[0].id, 18)
  assert.equal(command({ ...idle(), pickup: true, pickupId: '18' })?.pickupId, undefined)
  place(b, 0, 4)
  input(m, b, { pickup: true, pickupId: 18 })
  m.tick(dt)
  assert.equal(b.pickupCount, 0)
})
test('looking down selects the left or right gun when two overlap a live weapon pad', () => {
  const m = game(),
    s = m.state,
    p = s.players[0]
  place(p, 0, 0)
  s.drops.push(gun(11, -1.02), gun(12, 1.02, 'scout'))
  assert.equal(nearbyDrop(s, p), undefined)
  p.pitch = -1
  p.yaw = Math.PI / 2
  assert.equal(nearbyDrop(s, p)?.id, 11)
  p.yaw = -Math.PI / 2
  assert.equal(nearbyDrop(s, p)?.id, 12)
  inventory(s, p, { ...idle(), pickup: true, pickupId: 0 }, dt)
  assert.equal(weaponOf(p).key, 'launcher')
  assert.equal(s.drops.length, 2)
})
test('taking ammo for the stowed gun confirms the exact amount without changing slots', () => {
  const m = game(),
    s = m.state,
    p = s.players[0]
  place(p, 0, 0)
  p.slots[1] = { key: 'shotgun', ammo: 5, reserve: 10 }
  s.drops.push(gun(33, 1))
  input(m, p, { pickup: true, pickupId: 33 })
  m.tick(dt)
  assert.equal(p.active, 0)
  assert.deepEqual(p.slots[1], equip('shotgun'))
  assert.deepEqual(p.scavenged, { at: s.time, key: 'shotgun', rounds: 3 })
  assert.equal(s.drops[0].rounds, 1)
  advance(m, 1.6)
  assert.equal(p.scavenged, undefined)
  assert.equal(p.pickupCount, 1)
})
test('a refill cancels a reload without duplicating ammo and empty limited weapons cannot be farmed', () => {
  const m = game(),
    s = m.state,
    [p, q] = s.players
  place(p, 0, 0)
  p.slots[0] = { key: 'shotgun', ammo: 2, reserve: 11 }
  p.reload = 0.03
  s.drops.push({ ...gun(42, 1), rounds: 8 })
  inventory(s, p, { ...idle(), pickup: true, pickupId: 42 }, dt)
  inventory(s, p, idle(), 0.3)
  assert.deepEqual(weaponOf(p), equip('shotgun'))
  assert.equal(p.reload, 0)
  assert.equal(s.drops[0].rounds, 3)
  const scene = new Salvage()
  q.slots[0] = { key: 'launcher', ammo: 0, reserve: 0 }
  scene.release(m.plan, s, q)
  const empty = s.drops.at(-1)!
  Object.assign(empty, { x: 0, y: 0.064, z: 0 })
  s.time = 1
  assert.equal(empty.rounds, 0)
  assert.equal(nearbyDrop(s, p, empty.id), undefined)
})
test('one drop can supply two players without changing the first player’s active gun', () => {
  const m = game('holdout', 'court'),
    s = m.state,
    [a, b] = s.players
  const at = m.plan.spawns[0]
  for (const p of [a, b]) place(p, at.x, at.z, at.y)
  a.slots[1] = { key: 'shotgun', ammo: 5, reserve: 10 }
  s.drops.push({ ...gun(8, at.x), y: at.y + 0.064, z: at.z, rounds: 8 })
  for (const p of [a, b]) input(m, p, { pickup: true, pickupId: 8 })
  m.tick(dt)
  assert.equal(a.active, 0)
  assert.deepEqual(a.slots[1], equip('shotgun'))
  assert.deepEqual(weaponOf(b), { key: 'shotgun', ammo: 5, reserve: 0 })
  assert.equal(s.drops.length, 0)
  assert.deepEqual([a.scavenged?.rounds, b.scavenged?.rounds], [3, 5])
  input(m, b, { pickup: true, pickupId: 8 })
  advance(m, 0.4)
  assert.equal(b.pickupCount, 1)
  assert.equal(weaponOf(b).ammo, 5)
})

test('a close gun behind a pillar or on another floor cannot be taken using an old prompt', () => {
  const m = game(),
    s = m.state,
    p = s.players[0]
  place(p, 13.56, 2.95)
  const d = { ...gun(16, 14.65), z: 4.02 }
  s.drops.push(d)
  assert.ok(Math.hypot(d.x - p.x, d.z - p.z) < 1.75)
  inventory(s, p, { ...idle(), pickup: true, pickupId: d.id }, dt)
  assert.equal(p.pickupCount, 0)
  place(p, 13.56, 4.22)
  assert.equal(nearbyDrop(s, p, d.id), d)
  d.y = 3.3
  assert.equal(nearbyDrop(s, p, d.id), undefined)
})

test('mass casualties evict the oldest drops and expired physics never put them back', () => {
  const m = game(),
    s = m.state,
    p = s.players[0]
  const salvage = new Salvage()
  for (let i = 0; i < 35; i++) {
    s.time = i * 0.5
    salvage.release(m.plan, s, p)
    salvage.update(m.plan, s, dt)
  }
  assert.equal(s.drops.length, 24)
  assert.equal(s.drops[0].id, 12)
  assert.equal(s.drops.at(-1)?.id, 35)
  s.time += dropLifetime + 0.01
  salvage.update(m.plan, s, dt)
  salvage.update(m.plan, s, dt)
  assert.deepEqual(s.drops, [])
})

test('a train passenger loses their weapon through the open vestibule and it stays on the platform after departure', () => {
  const m = game('holdout', 'metro')
  const s = m.state,
    [p, q] = s.players
  const rail = new Railway(m.plan)
  const v = (s.wave!.transport = transport('metro', 3, 1, 0, 0))
  const scene = new Salvage()
  s.time = v.open
  rail.tick(s)
  assert.deepEqual(collisionPlan(structuredClone(s)).blocks, m.plan.blocks)
  for (const at of v.points) {
    const { ride, start } = landing(v, at, s.time)
    Object.assign(q, start)
    armRaider(q, 'breacher', 1)
    q.raider!.ride = ride
    q.impulse = { x: 7.3, z: 5.5, y: 5 }
    scene.release(m.plan, s, q)
  }
  for (; s.time < v.end + 1; s.time += dt) {
    rail.tick(s)
    scene.update(m.plan, s, dt)
  }
  assert.equal(s.drops.length, v.points.length)
  for (const d of s.drops) {
    assert.ok(d.normal && d.y < 0.07 && d.x < 16.15, JSON.stringify(d))
    place(p, d.x, d.z)
    assert.equal(nearbyDrop(s, p)?.id, d.id)
  }
})
