import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { closestPass, reflections, reportMix } from '../src/acoustics.ts'
import { grenadeGravity, grenadeSpeed } from '../src/arsenal.ts'
import { maps } from '../src/maps/index.ts'
import { point, type Position } from '../src/maps/plan.ts'
import { walk } from '../src/movement.ts'
import { GuestMotion, body } from '../src/prediction.ts'
import { Motion, compression, PresentationClock } from '../src/motion.ts'
import { Fall, Loose, safeStart, tossWeapon } from '../src/loose.ts'
import { direction, eyeOf, move, poses, traceMap, rayMap, support } from '../src/physics.ts'
import { equip, idle, type Shot, type Weapon } from '../src/rules.ts'
import { advance, dt, game, input, place } from './common.ts'

function duel(key: Weapon = 'rifle') {
  const m = game()
  const [a, b] = m.state.players
  place(a, 0, 5)
  place(b, 0, 1)
  a.slots[0] = equip(key)
  return { m, a, b, s: m.state }
}
function near(a: number, b: number, tolerance = 0.0001) {
  assert.ok(Math.abs(a - b) < tolerance, a + ' differs from ' + b)
}

test('running accelerates, brakes in under a quarter metre and can reverse without a speed bonus', () => {
  const { m, a } = duel()
  const step = (right: number) => walk(m.plan, a, { ...idle(), right }, dt)
  step(1)
  assert.ok(a.vx > 0 && a.vx < poses.stand.speed * 0.5)
  for (let i = 0; i < 6; i++) step(1)
  near(a.vx, poses.stand.speed)
  const x = a.x
  step(-1)
  assert.ok(a.vx > 0 && a.vx < poses.stand.speed)
  for (let i = 0; i < 6; i++) step(-1)
  near(a.vx, -poses.stand.speed)
  assert.ok(a.x < x)
  const braking = a.x
  for (let i = 0; i < 5; i++) step(0)
  near(a.vx, 0)
  assert.ok(braking - a.x < 0.25 && braking > a.x)
})

test('prediction at 30 and 60 Hz agrees on speed, travel, jump height and grounded state', () => {
  const { m, a, b } = duel()
  place(b, a.x, a.z)
  for (let frame = 0; frame < 26; frame++) {
    const c = { ...idle(), forward: frame < 20 ? 1 : 0, right: frame < 12 ? 0.5 : 0, jump: frame === 3 }
    walk(m.plan, a, c, 2 * dt)
    walk(m.plan, b, c, dt)
    walk(m.plan, b, { ...c, jump: false }, dt)
    for (const k of ['vx', 'vy', 'vz', 'x', 'y', 'z'] as const) near(a[k], b[k])
    assert.equal(a.grounded, b.grounded)
  }
})

test('a stale grounded snapshot cannot truncate a guest jump or replay the landing', () => {
  for (const batch of [1, 2, 6, 8]) {
    const { m, a } = duel()
    const pos = body(a),
      predict = new GuestMotion()
    predict.jump = true
    let peak = 0,
      landings = 0,
      takeoffs = 0
    // Simulate up to 267 ms of older data and sparse host snapshots.
    for (let frame = 0; frame < 84; frame += batch) {
      const grounded = pos.grounded
      predict.update(m.plan, pos, a, idle(), m.state.time, dt * batch)
      if (grounded && !pos.grounded) takeoffs++
      if (!grounded && pos.grounded) landings++
      peak = Math.max(peak, pos.y)
      if (frame >= 14 && a.takeoffTime < 0) input(m, a, { jump: true })
      for (let i = 0; i < batch; i++) m.tick(dt)
    }
    near(peak, 0.834, 0.05)
    assert.equal(landings, 1)
    assert.equal(takeoffs, 1)
    assert.deepEqual(pos, body(a))
  }
})

test('a guest recovers from a denied jump, a new life and a stalled connection', () => {
  const { m, a } = duel()
  const pos = body(a),
    predict = new GuestMotion()
  predict.jump = true
  for (let i = 0; i < 31; i++) {
    predict.update(m.plan, pos, a, idle(), m.state.time, dt)
    if (i === 14) assert.ok(pos.y > 0.7)
    m.tick(dt)
  }
  assert.ok(pos.grounded && pos.vy === 0 && pos.y === 0)
  predict.jump = true
  predict.reset()
  for (let i = 0; i < 50; i++) predict.update(m.plan, pos, a, { ...idle(), forward: 1 }, m.state.time, dt)
  const stalled = body(pos)
  assert.ok(stalled.grounded && stalled.z < a.z)
  for (let i = 0; i < 20; i++) predict.update(m.plan, pos, a, { ...idle(), forward: 1 }, m.state.time, dt)
  assert.deepEqual(pos, stalled)
  place(a, 0, -6)
  m.tick(dt)
  predict.update(m.plan, pos, a, idle(), m.state.time, dt)
  assert.deepEqual(pos, body(a))
})

test('guest smoothing stays on the ramp and cannot pull a player through cover', () => {
  const { a, m } = duel()
  place(a, 10.95, 4.04)
  a.vz = 5.45
  const inCover = body(a),
    predict = new GuestMotion()
  for (let i = 0; i < 8; i++) {
    predict.update(m.plan, inCover, a, { ...idle(), forward: -1 }, 1, dt)
    assert.ok(Number.isFinite(support(m.plan, inCover, inCover.y)))
  }
  predict.reset()
  place(a, 0, 18.75, 1.675)
  const onRamp = { ...body(a), z: 19.5, y: (3.35 * 3) / 7 }
  for (let i = 0; i < 48; i++) {
    predict.update(maps.spillway, onRamp, a, idle(), i * dt, dt)
    near(onRamp.y, support(maps.spillway, onRamp, onRamp.y))
  }
  near(onRamp.z, a.z, 0.001)
  near(onRamp.y, a.y, 0.001)
})

test('ledge grace is brief and consumed by takeoff even with a second press', () => {
  const m = game('ffa', 'spillway'),
    [a, b] = m.state.players
  for (const p of [a, b]) {
    place(p, 3.695, 0, 3.35)
    move(m.plan, p, 0.07, 0, dt)
    assert.ok(!p.grounded && p.vy < 0)
  }
  move(m.plan, a, 0, 0, dt, true)
  assert.ok(!a.grounded && a.vy > 4)
  const before = a.vy
  move(m.plan, a, 0, 0, dt, true)
  assert.ok(a.vy < before)
  for (let i = 0; i < 7; i++) move(m.plan, b, 0, 0, dt)
  move(m.plan, b, 0, 0, dt, true)
  assert.ok(b.vy < 0)
})

test('jumping just before a landing queues one jump, a stale or crouched press does not', () => {
  const { m, a, b } = duel()
  for (const p of [a, b]) Object.assign(p, { y: 0.195, vy: -4.8, grounded: false, grace: 0 })
  input(m, a, { jump: true })
  input(m, b, { jump: true, stance: 'crouch' })
  advance(m, 0.11)
  assert.ok(a.vy > 3 && a.takeoffTime > a.landTime)
  assert.ok(b.grounded && b.takeoffTime < 0)
  assert.ok(a.landSpeed > 5)
  assert.equal(a.steps, 1)
  input(m, a, { jump: true })
  advance(m, 0.9)
  assert.ok(a.grounded && a.jumpQueue === 0)
  assert.equal(a.steps, 2)
})

test('view lags rapid turns, settles at rest, honours all motion controls and handles wraparound', () => {
  const { s, a } = duel()
  const motion = new Motion()
  const sample = (yaw: number, zoom = 0) => motion.sample(s, a, a, yaw, 0, zoom, dt)
  sample(Math.PI - 0.001)
  assert.ok(Math.abs(sample(-Math.PI + 0.001).gunYaw) < 0.001)
  const turn = sample(2.38)
  assert.ok(Math.abs(turn.gunYaw) > 0.025)
  for (let i = 0; i < 60; i++) sample(2.38)
  assert.ok(Math.abs(sample(2.38).gunYaw) < 0.0001)
  const aimed = sample(1.7, 1)
  near(aimed.gunYaw, 0)
  a.vx = 4
  a.hurtTime = s.time
  a.damageYaw = 1.3
  const quiet = motion.sample(s, a, a, 1.4, 0.8, 0, dt, { sway: 0, shake: 0, bob: 0 })
  for (const value of Object.values(quiet)) near(value, 0)
  assert.ok(compression(0.05, 9) > compression(0.05, 4))
  assert.equal(compression(1, 9), 0)
})

test('surface rays match the damage sweep on slopes, undersides, metal, wood and open sky', () => {
  const down = { x: 0, y: -1, z: 0 },
    up = { x: 0, y: 1, z: 0 }
  const ramp = traceMap(maps.spillway, point(0, 18.75, 6), down)
  near(ramp.t, rayMap(maps.spillway, point(0, 18.75, 6), down))
  near(ramp.at.y, 1.675)
  near(ramp.normal.z, 3.35 / Math.hypot(10.5, 3.35))
  near(ramp.normal.y, 10.5 / Math.hypot(10.5, 3.35))
  const lower = traceMap(maps.spillway, point(0, 0, 1), up)
  near(lower.at.y, 2.99)
  assert.equal(lower.normal.y, -1)
  assert.equal(traceMap(maps.spillway, point(10.5, 0, 2), up).surface, 'sky')
  assert.equal(traceMap(maps.vault, point(0, -13.5, 1), down).surface, 'wood')
  assert.equal(traceMap(maps.vault, point(0, 0, 1), down).surface, 'metal')
  assert.equal(traceMap(maps.spillway, point(7.5, 19.5, 1), down).surface, 'gravel')
  assert.equal(traceMap(maps.vault, point(0, -13.5, 1), up).surface, 'concrete')
  const side = traceMap(maps.vault, point(10.95, 2.7, 1), direction(Math.PI, 0))
  assert.equal(side.surface, 'metal')
  assert.equal(side.normal.z, -1)
})

test('feedback distinguishes protection, body, head and a lethal volley without duplicate awards', () => {
  for (const kind of ['protected', 'body', 'head', 'kill'] as const) {
    const { m, s, a, b } = duel(kind === 'kill' ? 'shotgun' : 'rifle')
    if (kind === 'protected') b.shield = 0.6
    if (kind === 'kill') place(a, 0, 3.5)
    input(m, a, { pitch: kind === 'body' ? -0.14 : kind === 'kill' ? -0.23 : 0, shoot: true })
    m.tick(dt)
    assert.equal(a.feedback, kind)
    assert.equal(a.hitTime, m.state.time)
    assert.equal(s.shots.length, 1)
    const impacts = s.shots[0].impacts
    assert.equal(impacts.length, kind === 'kill' ? 10 : 1)
    assert.equal(impacts[0].target, b.id)
    if (kind === 'protected') assert.ok(a.hits === 0 && b.hp === 100 && b.hurtTime < 0)
    if (kind === 'kill') assert.ok(b.impulse.z < -4 && a.kills === 1 && b.deaths === 1)
    input(m, a)
    advance(m, 0.5)
    assert.equal(s.shots.length, 0)
  }
})

test('arc follows gravity, grenade lifts the victim, splash is attributed to the original weapon after a swap', () => {
  const { m, a, b, s } = duel('launcher')
  place(b, 0, -4)
  input(m, a, { shoot: true })
  m.tick(dt)
  input(m, a, { select: 1 })
  advance(m, 0.2)
  const g = s.grenades[0]
  near(g.z, a.z - grenadeSpeed * 0.2)
  near(g.y, eyeOf(a).y - 0.5 * grenadeGravity * 0.2 ** 2)
  assert.equal(a.active, 1)
  advance(m, 0.19)
  assert.equal(s.blasts.length, 1)
  assert.equal(s.grenades.length, 0)
  assert.equal(b.hp, 0)
  assert.equal(b.wound, 'blast')
  assert.ok(b.impulse.y > 4)
  assert.equal(a.feedback, 'kill')
})

test('near misses require an exposed listener beside a finite bullet path', () => {
  const { a, b, m } = duel()
  place(b, 0.67, 2)
  function shot(o: Position, at: Position): Shot {
    return {
      id: 1,
      time: 0,
      owner: a.id,
      weapon: 'rifle',
      origin: o,
      impacts: [{ at, normal: { x: 0, y: 0, z: 1 }, surface: 'concrete' }],
    }
  }
  const ray = shot(eyeOf(a), point(0, -5, 1.62))
  near(closestPass(m.plan, b, ray)!.distance, 0.67)
  assert.equal(closestPass(m.plan, a, ray), undefined)
  assert.equal(closestPass(m.plan, b, shot(eyeOf(a), point(0, 2.1, 1.62))), undefined)
  ray.impacts[0].target = b.id
  assert.equal(closestPass(m.plan, b, ray), undefined)
  // A line over low cover can pass close to a prone ear with metal between.
  place(b, 10.95, 4)
  b.stance = 'prone'
  assert.equal(closestPass(m.plan, b, shot(point(8.65, 4.98, 1.19), point(12.65, 4.98, 1.19))), undefined)
})

test('gun reports crossfade with range, reflections change between buildings, decks and open ground', () => {
  assert.equal(reportMix(4).far, 0)
  assert.ok(reportMix(33).far > reportMix(33).near)
  assert.equal(reportMix(75).far, 0)
  assert.ok(reportMix(10).seconds < reportMix(29).seconds)
  const ear = point(0, 0, 1.62)
  assert.ok(reflections(maps.vault, ear).feedback > reflections(maps.relay, point(12, 15, 2)).feedback)
  assert.ok(reflections(maps.spillway, ear).wet > reflections(maps.spillway, point(0, 0, 5)).wet)
  assert.notEqual(reflections(maps.vault, ear).delay, reflections(maps.turbine, ear).delay)
})

test('Holdout keeps the tiled station lively, the open deck dry and the rescue hangar enclosed', () => {
  const deck = reflections(maps.storm, point(0, 0, 5.07))
  const passage = reflections(maps.storm, point(9, -37, 1.62))
  const station = reflections(maps.metro, point(0, 0, 1.62))
  const court = reflections(maps.court, point(0, 0, 3.87))
  const baths = reflections(maps.grand, point(0, 0, 1.62))
  assert.ok(station.cutoff > baths.cutoff && station.feedback > baths.feedback)
  assert.ok(station.wet > court.wet && court.wet > deck.wet)
  assert.ok(passage.wet > deck.wet && passage.delay < deck.delay)
  assert.deepEqual(reflections(maps.storm, point(3, -22, 1.04)), deck)
})

test('debris rests on either bridge level, cannot launch through low cover and slides to rest on a ramp', () => {
  for (const [y, floor] of [
    [5, 3.35],
    [1.6, 0],
  ]) {
    const p = new Loose(new Vector3(0, y, 0), new Vector3(0, 1, 0), 0.017, 0.3, 5)
    p.advance(maps.spillway, 2.5)
    assert.ok(p.touches > 0 && p.stopped)
    near(p.pos.y, floor + 0.017, 0.003)
  }
  const blocked = safeStart(maps.vault, point(10.95, 3.7, 0.8), new Vector3(10.95, 0.9, 5.2), 0.05)
  assert.ok(blocked.z < 4.36)
  const ramp = new Loose(new Vector3(0, 2.4, 18.75), new Vector3(), 0.017, 0.3, 11)
  ramp.advance(maps.spillway, 3)
  assert.ok(ramp.stopped && ramp.touches > 0)
  near(ramp.pos.y, 0.017 + ((24 - ramp.pos.z) * 3.35) / 10.5, 0.003)
})

test('a fall releases a separate gun, reports one body contact and leaves player state untouched', () => {
  const { m, b } = duel()
  b.hp = 0
  b.hurtTime = 1
  b.impulse = { x: 0.2, y: 4.8, z: -6 }
  const original = structuredClone(b),
    f = new Fall(b)
  let hits = 0
  for (let i = 0; i < 150; i++) f.update(m.plan, 1 + i / 60, () => hits++)
  assert.equal(hits, 1)
  const weapon = tossWeapon(m.plan, b)
  weapon.advance(m.plan, 2.5)
  assert.ok(f.body.stopped && weapon.stopped)
  assert.ok(weapon.pos.distanceTo(f.body.pos) > 0.3)
  assert.deepEqual(b, original)
})

test('guest weapon animations interpolate between updates and stop on a stalled connection', () => {
  const clock = new PresentationClock()
  near(clock.frame(7, dt), 7)
  near(clock.frame(7, dt), 7 + dt)
  near(clock.frame(7, dt), 7 + dt * 2)
  near(clock.frame(7.05, dt), 7.05)
  for (let i = 0; i < 60; i++) clock.frame(7.05, dt)
  near(clock.frame(7.05, dt), 7.115)
  near(clock.frame(9, dt), 9)
})
