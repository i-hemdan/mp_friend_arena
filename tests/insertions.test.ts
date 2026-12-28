import test from 'node:test'
import assert from 'node:assert/strict'
import { maps, type MapId } from '../src/maps/index.ts'
import {
  approach,
  cars,
  disembark,
  doorOffset,
  doors,
  landing,
  Railway,
  trainOffset,
  trainX,
  transport,
} from '../src/insertions.ts'
import { armRaider, Assault, waveBudget, waveSize } from '../src/holdout.ts'
import { type Raider, type Deployment, formation } from '../src/raids.ts'
import { Crossfire } from '../src/pressure.ts'
import { navigation } from '../src/navigation.ts'
import { gap, support, visible } from '../src/physics.ts'
import { dt, game, place } from './common.ts'
import { Fireteams } from '../src/fireteam.ts'

test('all four insertions start and stop, have walkable exits, and connect to the base', () => {
  const cases: [MapId, number, 0 | 1][] = [
    ['court', 2, 0],
    ['court', 2, 1],
    ['metro', 3, 1],
    ['storm', 2, 1],
    ['storm', 3, 0],
  ]
  const seen = new Set<string>()
  for (const [map, n, lane] of cases) {
    const plan = maps[map],
      nav = navigation(plan)
    const v = transport(map, n, lane, 12, 0)
    seen.add(v.kind)
    const m = game('holdout', map)
    const p = m.state.players[1]
    assert.ok(v.open > v.time && v.open < v.leave && v.leave < v.end && v.points.length >= 3)
    for (const point of v.points) {
      armRaider(p, 'rifleman', 1, { role: 'rifleman', rank: 'regular', flank: false, squad: 500, lane })
      const { start, ride } = landing(v, point, v.open)
      Object.assign(p, start)
      p.raider!.ride = ride
      assert.ok(gap(start, point) > 0.5 && ride.end < v.leave)
      for (let t = ride.start; t < ride.end; t += 1 / 60) {
        const prev = { x: p.x, y: p.y, z: p.z }
        assert.ok(disembark(p, t))
        assert.ok(gap(p, prev) < 0.23)
        assert.ok(!p.grounded)
      }
      assert.equal(disembark(p, ride.end), false)
      assert.equal(gap(p, point), 0)
      assert.ok(p.grounded && !p.raider!.ride && p.cooldown > 0)
      assert.equal(support(plan, p, p.y), point.y)
      for (const alt of [false, true]) {
        let prev = point
        for (const goal of [...approach(plan, p.raider!, alt), plan.flags.blue]) {
          assert.equal(support(plan, goal, goal.y), goal.y, JSON.stringify({ map, goal, alt }))
          assert.ok(nav.path(prev, goal).length)
          prev = goal
        }
      }
    }
  }
  assert.deepEqual([...seen], ['rappel', 'train', 'boat', 'air'])
})
test('a train or boat landing on the first patrol’s side leaves a second approach open for the scout', () => {
  for (const map of ['metro', 'storm'] as const) {
    const m = game('holdout', map, 1),
      s = m.state,
      w = s.wave!,
      assault = new Assault()
    const attackers: number[] = []
    s.time = w.startsAt
    for (let t = 0; t < 180; t++) {
      assault.update(
        s,
        dt,
        () => 0.91,
        (lane, current) => current ?? m.plan.spawns.find(a => a.gate === lane)!,
        ({ unit, ride }) => {
          if (!ride) attackers.push(unit.lane)
        },
      )
      s.time += dt
    }
    assert.equal(w.transport?.lane, 1)
    assert.deepEqual(attackers.slice(0, 2), [1, 0])
  }
})
test('a blocked landing gets rerouted once and later transports can reinforce the same wave', () => {
  for (const map of ['metro', 'storm'] as const) {
    const m = game('holdout', map, 6),
      s = m.state,
      w = s.wave!,
      p = s.players[0]
    w.number = 8
    const roster = formation(s, waveSize(8, 6), 0)
    const signature = (u: Deployment) => [u.squad, u.role, u.rank].join('-')
    const assault = new Assault(),
      delivered: string[] = [],
      convoys = new Set<number>()
    const base = { x: p.x, y: p.y, z: p.z }
    let blocked = false,
      first = 0
    for (let i = 0; i < 3600 && s.score.blue !== 8; i++) {
      s.time = i / 30
      const before = w.transport
      if (before) {
        if (!first) first = before.time
        if (before.time === first && s.time >= before.open - 0.17) {
          Object.assign(p, before.points[0])
          blocked = true
        }
      } else Object.assign(p, base)
      for (const q of s.players) {
        if (q.raider && s.time - q.spawnTime > 8) q.hp = 0
      }
      assault.update(
        s,
        1 / 30,
        () => 0.1,
        (lane, current) => current ?? m.plan.spawns.find(v => v.gate === lane)!,
        ({ id, unit, ride, start }) => {
          assert.ok(s.time >= 6 && !w.startsAt, 'no damage or riders during resupply')
          if (ride) {
            assert.ok(before && ride.start >= before.open)
            assert.ok(before.time !== first || ride.to !== before.points[0])
            convoys.add(before.time)
          }
          assert.ok(!s.players.some(q => q.id === id))
          const actor = { ...p, ...start, spawnTime: s.time, respawn: 0, id }
          armRaider(actor, unit.role, 6, unit)
          s.players.push(actor)
          delivered.push(signature(unit))
        },
      )
      assert.ok(s.players.filter(q => q.hp && q.raider).length <= waveBudget(8, 6))
    }
    assert.ok(first > 0 && first < 6 && blocked)
    assert.ok(convoys.size >= 2)
    assert.deepEqual(delivered.sort(), roster.map(signature).sort())
    assert.equal(s.score.blue, 8)
  }
})

test('a Sun Court marksman can take just one advertised shot on the rope and loses it when the defender hides', () => {
  for (const hide of [false, true]) {
    const m = game('holdout', 'court'),
      s = m.state,
      [p, sniper] = s.players
    const v = (s.wave!.transport = transport('court', 5, 1, 0, 0))
    s.time = v.open
    s.wave!.startsAt = 15
    place(p, 1.55, 7)
    const { ride, start } = landing(v, v.points[0], s.time, true)
    assert.ok(ride.watchAt && ride.end < v.leave - 0.33)
    Object.assign(sniper, start, { team: 'red', bot: true, hp: 60 })
    armRaider(sniper, 'marksman', 1)
    sniper.raider!.ride = ride
    let sighted = 0
    while (s.time < ride.end) {
      m.tick(dt)
      if (sniper.raider!.action === 'scope' && !sighted) sighted = s.time
      if (hide && sighted && s.time >= sighted + 0.52) place(p, 4.46, 7)
      if (sniper.shots) assert.ok(sighted && s.time - sighted >= 1.1)
    }
    assert.ok(sighted)
    assert.equal(sniper.shots, hide ? 0 : 1)
    if (sniper.shots) assert.equal(sniper.lastWeapon, 'scout')
    assert.ok(sniper.grounded && !sniper.raider!.ride)
    assert.ok(gap(sniper, ride.to) < 0.3)
  }
})
test('only the active match gets moving rail cars, closed leaves block a shot and open doors expose riders', () => {
  const m = game('holdout', 'metro'),
    plan = m.plan
  const rail = new Railway(plan)
  const s = m.state,
    wave = s.wave!
  const v = (wave.transport = transport('metro', 4, 0, 2, 0))
  const prev = maps.metro.blocks.length
  const z = cars[0] - doorOffset
  const eye = { x: 15.43, y: 1.64, z }
  const through = { x: 22.34, y: 1.64, z }
  const cabin = { x: trainX - 0.88, y: 1.64, z }
  assert.ok(visible(plan, eye, through))
  s.time = v.open - 0.5
  rail.tick(s)
  assert.ok(trainOffset(v, s.time) > 0 && doors(v, s.time) === 0)
  assert.ok(!visible(plan, eye, cabin))
  s.time = v.open
  rail.tick(s)
  assert.equal(trainOffset(v, s.time), 0)
  assert.equal(doors(v, s.time), 1)
  assert.ok(visible(plan, eye, cabin) && !visible(plan, eye, through))
  assert.ok(!visible(plan, { ...eye, z: cars[0] }, { ...cabin, z: cars[0] }))
  assert.ok(visible(maps.metro, eye, through))
  assert.equal(maps.metro.blocks.length, prev)
  s.time = v.end + 0.01
  rail.tick(s)
  assert.ok(visible(plan, eye, through))
  assert.equal(plan.blocks.length, prev)
})
test('staged breachers pause together, split, and never reassemble at the same doorway', () => {
  const m = game('holdout', 'metro', 3),
    s = m.state,
    [, a, b] = s.players
  const pair = new Fireteams(m.plan)
  for (const p of [a, b])
    armRaider(p, 'rifleman', 1, { role: 'rifleman', rank: 'regular', flank: false, lane: 0, squad: 510 })
  const anchor = approach(m.plan, a.raider as Raider, false)[1]
  place(a, anchor.x, anchor.z)
  place(b, anchor.x + 1.1, anchor.z)
  s.time = 4
  pair.assemble(s, a, [b])
  assert.equal(a.raider!.action, 'stack')
  assert.ok(pair.entry(s, a)?.quiet)
  s.time += 0.84
  assert.ok(pair.entry(s, a)?.run)
  assert.equal(pair.entry(s, b)?.motion, 'hold')
  s.time += 0.67
  assert.ok(pair.entry(s, b)?.run)
  s.time += 2
  assert.ok(!pair.entry(s, b))
  pair.assemble(s, a, [b])
  assert.equal(a.raider!.action, undefined)
})
test('a larger roster still limits simultaneous fire independently per living target', () => {
  assert.equal(waveSize(1, 1), 7)
  assert.equal(waveSize(9, 1), 21)
  assert.equal(waveBudget(9, 6), 11)
  const m = game('holdout', 'court', 6),
    s = m.state,
    [p, q, ...raiders] = s.players
  const pressure = new Crossfire()
  s.wave!.number = 3
  s.time = 4
  for (const a of raiders) {
    armRaider(a, 'rifleman', 2)
    a.shotTime = s.time
  }
  assert.ok(pressure.permit(s, raiders[0], p))
  assert.ok(pressure.permit(s, raiders[1], p))
  assert.ok(!pressure.permit(s, raiders[2], p))
  assert.ok(pressure.permit(s, raiders[2], q))
  raiders[0].reload = 0.7
  assert.ok(pressure.permit(s, raiders[3], p))
  assert.equal(pressure.permit(s, raiders[1], p), true)
})
