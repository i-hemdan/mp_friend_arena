import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Match } from '../src/game.ts'
import { hitTest, nearbyPad } from '../src/arsenal.ts'
import { assign, capacity, equip, modes, roster, weaponOf, weapons, type Mode } from '../src/rules.ts'
import { direction, eyeOf, proneSpan } from '../src/physics.ts'
import { point } from '../src/maps/plan.ts'
import { advance, dt, game, input, members, place, seed } from './common.ts'

function duel(mode: Mode = 'ffa') {
  const m = game(mode)
  const [a, b] = m.state.players
  place(a, 0, 5)
  place(b, 0, 1)
  return { m, a, b }
}

test('starter loadout, ray headshot, kill credit, spawn reset and protection', () => {
  const { m, a, b } = duel()
  assert.deepEqual(a.slots, [equip('rifle'), equip('pistol')])
  b.slots[1] = equip('scout')
  input(m, a, { shoot: true })
  m.tick(dt)
  assert.equal(b.hp, 100 - weapons.rifle.critical)
  assert.equal(weaponOf(a).ammo, 29)
  advance(m, 0.38)
  assert.equal(a.kills, 1)
  assert.equal(b.hp, 0)
  assert.equal(b.deaths, 1)
  assert.equal(b.killer, a.name)
  input(m, a)
  advance(m, 2.7)
  assert.equal(b.hp, 100)
  assert.ok(b.shield > 1.1)
  assert.deepEqual(b.slots, [equip('rifle'), equip('pistol')])
  input(m, b, { shoot: true })
  m.tick(dt)
  assert.equal(b.shield, 0)
})

test('shield blocks incoming damage until the player acts', () => {
  const { m, a, b } = duel()
  b.shield = 1.9
  input(m, a, { shoot: true })
  advance(m, 0.32)
  assert.equal(b.hp, 100)
  assert.equal(a.hits, 0)
  input(m, b, { shoot: true })
  advance(m, 0.2)
  assert.equal(b.shield, 0)
  assert.ok(b.hp < 100)
})

test('solid walls block fire and friendly players do not take damage', () => {
  const { m, a, b } = duel()
  place(a, 4.8, 1.3)
  place(b, 4.8, -6.2)
  input(m, a, { shoot: true })
  advance(m, 1.2)
  assert.equal(b.hp, 100)
  const match = game('tdm', 'vault', 3)
  const [one, , ally] = match.state.players
  place(one, 0, 4)
  place(ally, 0, 1)
  assert.equal(one.team, ally.team)
  input(match, one, { shoot: true })
  advance(match, 1)
  assert.equal(ally.hp, 100)
})

test('score limits freeze both individual and team deathmatch', () => {
  for (const mode of ['ffa', 'tdm'] as const) {
    const { m, a } = duel(mode)
    if (mode === 'ffa') a.kills = modes.ffa.limit - 1
    else m.state.score.blue = modes.tdm.limit - 1
    input(m, a, { shoot: true })
    advance(m, 0.54)
    assert.equal(m.state.winner, mode === 'ffa' ? a.id : 'blue')
    const state = structuredClone(m.state)
    advance(m, 2)
    assert.deepEqual(m.state, state)
  }
})

test('automatic reload locks fire then refills the rifle, partial reserves are conserved', () => {
  const { m, a } = duel()
  const gun = weaponOf(a)
  gun.ammo = 0
  input(m, a, { shoot: true })
  advance(m, 0.25)
  assert.equal(a.shots, 0)
  assert.ok(a.reload > 0)
  input(m, a)
  advance(m, weapons.rifle.load)
  assert.equal(gun.ammo, 30)
  a.slots[0] = { ...equip('shotgun'), ammo: 2, reserve: 3 }
  input(m, a, { reload: true })
  advance(m, weapons.shotgun.load + 0.1)
  assert.deepEqual(weaponOf(a), { key: 'shotgun', ammo: 5, reserve: 0 })
  weaponOf(a).ammo = 0
  m.tick(dt)
  assert.deepEqual(weaponOf(a), equip('rifle'))
})

test('manual reload after releasing the trigger works during cooldown', () => {
  const { m, a } = duel()
  input(m, a, { shoot: true })
  m.tick(dt)
  assert.ok(a.cooldown > 0)
  input(m, a, { reload: true })
  m.tick(dt)
  assert.ok(a.reload > 0)
  advance(m, weapons.rifle.load + 0.1)
  assert.equal(weaponOf(a).ammo, weapons.rifle.size)
})

test('a pad swaps only the active slot, clears immunity, is shared and regenerates', () => {
  const m = game()
  const [p, q] = m.state.players,
    pad = m.state.pads[0]
  Object.assign(p, point(0, 0))
  assert.ok(p.shield > 0)
  input(m, p, { select: 1 })
  advance(m, 0.25)
  assert.equal(weaponOf(p).key, 'pistol')
  input(m, p, { pickup: true })
  m.tick(dt)
  assert.deepEqual(p.slots, [equip('rifle'), equip('launcher')])
  assert.equal(p.shield, 0)
  assert.equal(p.pickupCount, 1)
  assert.equal(pad.remaining, weapons.launcher.respawn)
  place(q, 0, 0)
  input(m, q, { pickup: true })
  m.tick(dt)
  assert.equal(q.pickupCount, 0)
  advance(m, 36.1)
  assert.equal(pad.remaining, 0)
  input(m, p, { pickup: true })
  m.tick(dt)
  assert.equal(pad.remaining, 0, 'no stealing the spawn with full ammo')
  input(m, q, { pickup: true })
  m.tick(dt)
  assert.equal(q.pickupCount, 1)
})

test('weapons on decks cannot be taken from below', () => {
  const m = game('tdm', 'spillway'),
    p = m.state.players[0]
  place(p, 0, -9.225)
  assert.equal(nearbyPad(m.state, p), undefined)
  place(p, 0, -9.225, 3.35)
  assert.equal(nearbyPad(m.state, p)?.weapon, 'scout')
})

test('between-frame inputs latch fire, selection, jump, pickup and reload once', () => {
  const { m, a } = duel()
  input(m, a, { shoot: true, jump: true })
  input(m, a)
  m.tick(dt)
  assert.equal(a.shots, 1)
  assert.ok(!a.grounded)
  advance(m, 1)
  assert.equal(a.shots, 1)
  assert.ok(a.grounded)
  input(m, a, { reload: true })
  input(m, a)
  m.tick(dt)
  assert.ok(a.reload > 0)
  input(m, a, { select: 1 })
  input(m, a)
  advance(m, 0.35)
  assert.equal(a.active, 1)
  assert.equal(a.reload, 0)
  place(a, 0, 0)
  input(m, a, { pickup: true })
  input(m, a)
  m.tick(dt)
  assert.equal(a.slots[1].key, 'launcher')
})

test('a stalled host releases held controls but consumes the guest’s pending actions once', () => {
  const { m, a } = duel()
  const { x, z } = a
  input(m, a, { select: 1, stance: 'prone', forward: 1, right: 1, sprint: true })
  m.releaseHeld(a.id)
  advance(m, 0.35)
  assert.equal(a.active, 1)
  assert.equal(a.stance, 'prone')
  assert.deepEqual([a.x, a.z], [x, z])
  input(m, a, { shoot: true, aim: true })
  m.releaseHeld(a.id)
  advance(m, 0.8)
  assert.equal(a.shots, 1)
  assert.equal(m.controls.get(a.id)?.aim, false)
  input(m, a, { reload: true })
  m.releaseHeld(a.id)
  m.tick(dt)
  assert.ok(a.reload > 0)
  advance(m, weapons.pistol.load + 0.1)
  assert.equal(weaponOf(a).ammo, weapons.pistol.size)
  assert.equal(a.shots, 1)
  assert.equal(m.controls.get(a.id)?.reload, false)
})

test('staying out of combat restores health only after a delay', () => {
  const { m, a, b } = duel()
  input(m, a, { shoot: true })
  m.tick(dt)
  input(m, a)
  const hp = b.hp
  advance(m, 4.4)
  assert.equal(b.hp, hp)
  advance(m, 0.5)
  assert.ok(b.hp > hp && b.hp < 100)
  advance(m, 2)
  assert.equal(b.hp, 100)
})

test('stance changes affect head clearance, body hits and prone legs near walls', () => {
  const { m, a, b } = duel()
  const ray = direction(0, 0)
  assert.ok(hitTest(m.plan, eyeOf(a), ray, b).critical)
  b.stance = 'crouch'
  assert.equal(hitTest(m.plan, eyeOf(a), ray, b).t, Infinity)
  a.stance = 'crouch'
  assert.ok(hitTest(m.plan, eyeOf(a), ray, b).critical)
  b.stance = 'prone'
  assert.equal(hitTest(m.plan, eyeOf(a), ray, b).t, Infinity)
  const across = direction(-Math.PI / 2, 0)
  assert.ok(hitTest(m.plan, point(-1, 2.1, 0.18), across, b).t < 1)
  assert.equal(proneSpan(m.plan, b).length, 1.33)
  b.z = m.plan.halfZ - 0.45
  assert.ok(proneSpan(m.plan, b).length < 0.4)
})

test('prone hit volumes follow ramp pitch and leave clear space above the boots', () => {
  const m = game('tdm', 'spillway')
  const p = m.state.players[1],
    ray = direction(-Math.PI / 2, 0)
  place(p, 0, 18.75, 1.675)
  p.stance = 'prone'
  for (const sign of [-1, 1]) {
    p.yaw = sign === 1 ? 0 : Math.PI
    const span = proneSpan(m.plan, p)
    const z = p.z + span.length * sign
    const footY = p.y + span.rise
    assert.ok(Math.abs(span.rise + (sign * span.length * 3.35) / 10.5) < 1e-5)
    assert.ok(hitTest(m.plan, point(-1, z, footY + 0.16), ray, p).t < 1)
    assert.equal(hitTest(m.plan, point(-1, z, footY + 0.67), ray, p).t, Infinity)
    assert.equal(hitTest(m.plan, point(-1, z, footY - 0.28), ray, p).t, Infinity)
  }
})

test('Scout kills on a head hit and Pump pellets are strongest up close', () => {
  for (const weapon of ['scout', 'shotgun'] as const) {
    const { m, a, b } = duel()
    a.slots[0] = equip(weapon)
    if (weapon === 'shotgun') {
      a.z = 2.4
      a.pitch = -0.22
    }
    input(m, a, { shoot: true })
    m.tick(dt)
    assert.equal(b.hp, 0)
    assert.equal(a.shots, 1)
    assert.equal(a.kills, 1)
  }
})

test('GL2 travels over time, bursts on contact and cannot damage through walls', () => {
  const { m, a, b } = duel()
  a.slots[0] = equip('launcher')
  input(m, a, { shoot: true })
  m.tick(dt)
  input(m, a)
  assert.equal(m.state.grenades.length, 1)
  assert.equal(b.hp, 100)
  advance(m, 0.3)
  assert.equal(m.state.grenades.length, 0)
  assert.equal(m.state.blasts.length, 1)
  assert.equal(b.hp, 0)
  assert.ok(a.hp < 100 && a.hp > 0)
  const other = duel()
  place(other.a, 4.8, 1.3)
  place(other.b, 4.8, -5.82)
  other.a.slots[0] = equip('launcher')
  input(other.m, other.a, { shoot: true })
  advance(other.m, 0.3)
  assert.equal(other.m.state.blasts.length, 1)
  assert.equal(other.b.hp, 100)
})

test('rosters leave space for friends and distribute players and bots according to team preferences', () => {
  const humans = members()
  assert.equal(roster(humans, 5).length, capacity)
  assert.equal(roster(humans.slice(0, 1), 5).length, capacity)
  assert.deepEqual(roster(humans, 0), humans)
  assert.deepEqual(assign(humans, 'ffa'), ['free', 'free'])
  assert.deepEqual(assign(roster(humans, 4), 'tdm'), ['blue', 'red', 'blue', 'red', 'blue', 'red'])
  const friends = humans.map(p => ({ ...p, preference: 'red' as const }))
  assert.deepEqual(assign(roster(friends, 2), 'ctf'), ['red', 'red', 'blue', 'blue'])
})

test('a solo bot can track nearby gunfire, navigate obstacles and acquire the source on every map', async () => {
  const { mapIds } = await import('../src/maps/index.ts')
  for (const map of mapIds) {
    const m = new Match(roster(members(1), 1), { mode: 'ffa', map }, seed())
    const player = m.state.players[0]
    for (let frame = 0; frame < 18 * 60 && !m.state.players[1].shots; frame++) {
      input(m, player, { shoot: frame % 42 === 0, pitch: 1.25 })
      m.tick(dt)
    }
    assert.ok(m.state.players[1].shots > 0, map)
  }
})
