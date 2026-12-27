import { test } from 'node:test'
import assert from 'node:assert/strict'
import { holdoutIds, mapIds, maps, mapsFor } from '../src/maps/index.ts'
import { point, zoneAt, type Position } from '../src/maps/plan.ts'
import { exposedAt } from '../src/spawns.ts'
import { navigation } from '../src/navigation.ts'
import {
  canWalk,
  direction,
  distance,
  inside,
  materialAt,
  move,
  poses,
  rayMap,
  support,
  topAt,
  traceMap,
  visible,
  type Body,
} from '../src/physics.ts'
import { walk } from '../src/movement.ts'
import { idle, teams } from '../src/rules.ts'
import { dt } from './common.ts'

const eye = (p: Position) => ({ ...p, y: p.y + poses.stand.eye })
const body = (x: number, z: number): Body => ({
  x,
  z,
  y: 0,
  vx: 0,
  vy: 0,
  vz: 0,
  grace: 0,
  jumpQueue: 0,
  stance: 'stand',
  grounded: true,
})

test('six competitive arenas with all three contested pickups', () => {
  assert.equal(mapIds.length, 6)
  for (const id of mapIds) {
    const plan = maps[id]
    assert.equal(plan.id, id)
    assert.deepEqual([...new Set(plan.pickups.map(p => p.weapon))].sort(), ['launcher', 'scout', 'shotgun'])
    for (const p of plan.pickups) assert.ok(Math.abs(p.x) < 1)
  }
})

test('the expanded footprints retain the original heights of all playable levels', () => {
  for (const [id, w, d, height, deck] of [
    ['vault', 54, 42, 4.6, 0],
    ['spillway', 81, 54, 7.5, 3.35],
    ['switchyard', 75, 60, 6.6, 2.4],
    ['turbine', 63, 63, 8, 3.1],
    ['relay', 87, 63, 8.5, 3.8],
  ] as const) {
    const plan = maps[id]
    assert.deepEqual([plan.halfX * 2, plan.halfZ * 2, plan.height], [w, d, height], id)
    const raised = plan.blocks.filter(b => b.kind === 'deck' || b.up)
    assert.equal(raised.length > 0, deck > 0, id)
    for (const block of raised) {
      // Solid piers use the same block type as the deck. They finish at
      // its underside, while both the ramps and deck meet the player.
      const overhead = raised.find(other => other.bottom > 0 && other !== block && inside(block, other))
      assert.equal(block.top, overhead?.bottom ?? deck, id)
    }
  }
})

test('every navigation point is supported and connected to the rest of the arena', () => {
  for (const plan of Object.values(maps)) {
    const nav = navigation(plan)
    const reached = new Set([nav.nearest(plan.flags.blue).index])
    for (const index of reached) {
      const node = nav.nodes[index]
      assert.equal(support(plan, node, node.y), node.y, plan.id)
      for (const neighbor of node.neighbors) reached.add(neighbor)
    }
    assert.equal(reached.size, nav.nodes.length, plan.id)
  }
})

test('all four fort approaches meet the walkable deck without a ledge behind the sandbags', () => {
  const plan = maps.relay,
    nav = navigation(plan)
  for (const side of [-1, 1]) {
    for (const p of [point(10 * side, 0, 3.8), point(0, 10 * side, 3.8)]) {
      const n = nav.nearest(p)
      assert.deepEqual([n.x, n.z, n.y], [p.x, p.z, p.y])
      assert.equal(support(plan, n, n.y), 3.8)
      assert.ok(canWalk(plan, n, point(p.x * 0.9, p.z * 0.9, 3.8)))
    }
    for (const p of [point(9.83 * side, 6 * side), point(6 * side, -9.83 * side)])
      assert.equal(support(plan, p, 3.8), Infinity)
  }
})

test('valley, quay and dam openings suppress floating bullet marks but still stop movement', () => {
  const north = point(0, -1)
  for (const [id, x, z, height] of [
    ['relay', -14.25, -30, 1.17],
    ['switchyard', 0, -28.5, 1.28],
    ['spillway', 0, -25.5, 4.785],
  ] as const) {
    const plan = maps[id]
    const origin = point(x, z, height + 0.2)
    const high = traceMap(plan, origin, north)
    assert.equal(high.surface, 'sky', id)
    assert.equal(high.t, rayMap(plan, origin, north), id)
    assert.equal(high.at.z, -plan.halfZ, id)
    assert.equal(traceMap(plan, point(x, z, height - 0.1), north).surface, 'concrete', id)
    assert.equal(traceMap(plan, point(x, z, height + 0.02), north, 0.05).surface, 'concrete', id)
    assert.equal(support(plan, point(x, -plan.halfZ), 0), Infinity, id)
  }
  assert.equal(traceMap(maps.switchyard, point(24, -28.5, 2), north).surface, 'concrete')
  assert.equal(traceMap(maps.switchyard, point(18.28, -28.5, 2), north, 0.04).surface, 'concrete')
  assert.equal(traceMap(maps.relay, point(42, 1.5, 1.8), point(1, 0)).surface, 'sky')
})

test('equipment and cover use their model materials for hits and steps', () => {
  assert.equal(traceMap(maps.switchyard, point(19.5, -6, 1.4), point(0, -1)).surface, 'metal')
  assert.equal(traceMap(maps.turbine, point(0, -10.5, 1.6), point(0, 1)).surface, 'metal')
  assert.equal(traceMap(maps.relay, point(32.4, -15, 1.5), point(-1, 0)).surface, 'wood')
  for (const [p, surface] of [
    [point(24, 18, 1.2), 'wood'],
    [point(6, -9.2, 4.92), 'gravel'],
  ] as const) {
    assert.equal(materialAt(maps.relay, p), surface)
    const hit = traceMap(maps.relay, { ...p, y: p.y + 0.26 }, point(0, 0, -1))
    assert.equal(hit.surface, surface)
    assert.ok(Math.abs(hit.at.y - p.y) < 0.0001)
  }
})

test('the turbine shoulders allow a shot from the gallery while the spindle blocks the centre', () => {
  const p = point(-12.75, 4.42, 4.7)
  assert.ok(visible(maps.turbine, p, point(12.75, 4.42, 4.7)))
  assert.ok(!visible(maps.turbine, point(-12.75, 0, 4.7), point(12.75, 0, 4.7)))
  assert.ok(!visible(maps.turbine, { ...p, y: 3.94 }, point(12.75, 4.42, 3.94)))
})

for (const plan of Object.values(maps)) {
  test(plan.name + ' has walkable spawns, flags, perches, pads, direct routes and flanks', () => {
    const nav = navigation(plan)
    for (const p of [
      ...plan.spawns,
      ...plan.pickups,
      ...plan.flanks,
      ...Object.values(plan.flags),
      ...plan.vantages,
    ]) {
      assert.equal(support(plan, p, p.y), p.y, JSON.stringify(p))
      assert.ok(canWalk(plan, p, nav.nearest(p)), JSON.stringify(p))
      for (const side of teams)
        assert.ok(nav.path(plan.flags[side], p).length, side + ' cannot reach ' + JSON.stringify(p))
    }
    assert.ok(plan.routes.filter(r => r.kind === 'flank').length >= 2)
    for (const route of plan.routes) {
      const line = route.points.map(([x, z, y]) => {
        const floors = plan.blocks.filter(
          b =>
            inside({ x, z }, b, 0.001) &&
            (b.up || (b.kind === 'deck' && (!b.bottom || route.kind === 'sight'))),
        )
        return point(x, z, y ?? Math.max(0, ...floors.map(b => topAt(b, { x, z }))))
      })
      for (let i = 1; i < line.length; i++) {
        const a = line[i - 1],
          b = line[i]
        const message = route.kind + ' ' + JSON.stringify([a, b])
        if (route.kind === 'sight') assert.ok(visible(plan, eye(a), eye(b)), message)
        else {
          assert.ok(canWalk(plan, a, b), message)
          assert.ok(canWalk(plan, b, a), message + ' reverse')
        }
      }
    }
  })
  if (plan.holdout) continue
  test(plan.name + ' hides home spawns from opposing starts, power pads and marked vantages', () => {
    for (const side of teams) {
      const starts = plan.spawns.filter(s => s.side === side)
      assert.ok(starts.length >= 8)
      for (const p of starts) {
        assert.ok(Math.abs(p.x) > plan.halfX / 2 && p.x < 0 === (side === 'blue'))
        assert.ok(rayMap(plan, eye(p), direction(p.yaw, 0)) > 3)
        for (const q of [
          ...plan.vantages,
          ...plan.pickups,
          ...plan.spawns.filter(q => q.side !== 'free' && q.side !== side),
        ]) {
          const pair = JSON.stringify([p, q])
          assert.ok(!exposedAt(plan, eye(q), p), pair)
          assert.ok(!visible(plan, eye(q), eye(p)), pair)
          assert.ok(!visible(plan, eye(q), { ...p, y: p.y + 0.95 }), pair)
        }
      }
      // At least six positions are too far apart for any five players to occupy them all.
      const separated: Position[] = []
      for (const p of starts) if (separated.every(q => distance(p, q) > 3.1)) separated.push(p)
      assert.ok(separated.length >= 6, JSON.stringify(separated))
    }
  })
}

test('three dedicated Holdout maps have independent deployment and approach positions', () => {
  assert.equal(holdoutIds.length, 3)
  assert.deepEqual(mapsFor('holdout'), holdoutIds)
  for (const mode of ['ctf', 'tdm', 'ffa'] as const) assert.deepEqual(mapsFor(mode), mapIds)
  for (const id of holdoutIds) {
    const plan = maps[id]
    assert.ok(plan.holdout && !mapIds.includes(id) && plan.id === id)
    assert.deepEqual(plan.pickups.map(p => p.weapon).sort(), ['launcher', 'scout', 'shotgun'])
    for (const side of teams) {
      const separated: Position[] = []
      for (const p of plan.spawns.filter(p => p.side === side)) {
        assert.ok(rayMap(plan, eye(p), direction(p.yaw, 0)) > 3, JSON.stringify(p))
        if (separated.every(q => distance(p, q) > 3.1)) separated.push(p)
      }
      assert.ok(separated.length >= 14, id + side + separated.length)
    }
  }
})

test('the hotel distinguishes pool, coping, gallery and service level below it', () => {
  const plan = maps.grand
  const coping = point(11, 0, 1.44),
    gallery = point(0, 12, 3.6)
  assert.ok(canWalk(plan, point(0, 0), coping) && canWalk(plan, coping, point(17, 0)))
  assert.equal(zoneAt(plan, coping), '06|Baths')
  assert.equal(zoneAt(plan, gallery), '↑|Balcony')
  assert.equal(support(plan, gallery, 0), 0)
  assert.equal(support(plan, gallery, gallery.y), gallery.y)
  assert.ok(!visible(plan, eye(point(0, 12)), eye(gallery)))
})

test('all Holdout arrival points are screened from the other gate, pitch and perch', () => {
  for (const id of holdoutIds) {
    const plan = maps[id],
      front = plan.front!
    for (const a of [
      ...front.guard,
      front.forward,
      ...front.gates.flatMap(g => [g.perch, g.siege, g.mouth, ...g.routes.flat()]),
    ]) {
      assert.ok(Math.abs(support(plan, a, a.y) - a.y) < 0.001, JSON.stringify({ id, a }))
      assert.ok(canWalk(plan, a, navigation(plan).nearest(a)), JSON.stringify({ id, a }))
    }
    const red = plan.spawns.filter(p => p.side === 'red')
    const blue = plan.spawns.filter(p => p.side === 'blue')
    // A defender holding forward should come out of the pocket before
    // meeting a wall, including at the two turns in the hangar.
    for (const p of blue)
      assert.ok(rayMap(plan, eye(p), direction(p.yaw, 0), 6, 0.31) > 5, JSON.stringify({ id, p }))
    for (const group of [red, blue]) {
      for (const lane of [0, 1]) assert.ok(group.filter(p => p.gate === lane).length >= 7, id)
      const angles =
        group === blue
          ? [...red, ...front.gates.flatMap(g => [g.perch, g.siege])]
          : [...front.guard, front.forward]
      for (const q of angles)
        for (const p of group) assert.ok(!exposedAt(plan, eye(q), p), JSON.stringify({ id, p, q }))
    }
  }
})

test('Last Stop has real train gaps and two independent paths across the baggage crossing', () => {
  const plan = maps.metro
  for (const x of [-5.9, 10.15]) {
    assert.ok(canWalk(plan, point(x, -26), point(x, -19)))
    assert.ok(!visible(plan, eye(point(x - 4, -26)), eye(point(x - 4, -19))))
  }
  const upper = point(-4, 3.5, 3.3),
    lower = point(-4, 3.5)
  assert.equal(support(plan, lower, 0), 0)
  assert.equal(support(plan, upper, 3.3), 3.3)
  assert.ok(!visible(plan, eye(upper), eye(lower)))
  assert.ok(canWalk(plan, point(-4, -10), upper))
  assert.ok(canWalk(plan, point(-4, 17), upper))
  assert.ok(canWalk(plan, point(-11, 3.5), point(5, 3.5)))
  assert.equal(zoneAt(plan, lower), '↓|Baggage')
  assert.equal(zoneAt(plan, upper), '↑|Transfer')
})

test('Sun Court has two stairs to home, a pass below the aqueduct and two raised galleries', () => {
  const plan = maps.court
  for (const x of [-16.5, 7.5]) {
    assert.ok(canWalk(plan, point(x, 11.5), point(x, 22, 2.25)))
    assert.ok(canWalk(plan, point(x, 22, 2.25), point(x, 11.5)))
  }
  assert.ok(canWalk(plan, point(-18, -20), point(-18, -14)))
  assert.equal(traceMap(plan, eye(point(-18, -17)), point(0, 0, 1)).at.y, 5.4)
  for (const g of plan.front!.gates) assert.equal(support(plan, g.perch, g.perch.y), 2.25)
})

test('Stormwatch allows a crouched crossing under the tail and blocks fire through the cabin', () => {
  const plan = maps.storm
  const p = body(3, -19.5)
  move(plan, p, 0, -5, dt)
  assert.ok(p.z > -21.6)
  p.stance = 'crouch'
  move(plan, p, 0, -1, dt)
  assert.equal(support(plan, p, 0, poses.crouch.height), 0)
  assert.equal(support(plan, p, 0), Infinity)
  walk(plan, p, idle(), dt)
  assert.equal(p.stance, 'crouch')
  move(plan, p, 0, -3, dt)
  walk(plan, p, idle(), dt)
  assert.equal(p.stance, 'stand')
  assert.ok(p.z < -24.5)
  assert.ok(!visible(plan, eye(point(-3, -19.5)), eye(point(-3, -24.5))))
  assert.ok(visible(plan, point(3, -19.5, 1.04), point(3, -24.5, 1.04)))
})

test('Stormwatch bridge supports both approaches above open water without an invisible lower level', () => {
  const plan = maps.storm,
    mid = point(0, 0.5, 3.45)
  assert.equal(support(plan, mid, 0), Infinity)
  assert.equal(support(plan, mid, mid.y), mid.y)
  for (const x of [-16.5, 16.5]) {
    const post = point(x, 0.5, 3.45)
    assert.ok(canWalk(plan, post, mid) && canWalk(plan, mid, post))
    for (const z of [-20.5, 14.5]) assert.ok(canWalk(plan, point(x, z), post))
  }
  for (const z of [-6, 10, 31]) {
    const p = point(0, z)
    assert.equal(support(plan, p, 0), Infinity)
    assert.equal(traceMap(plan, eye(p), point(0, 0, -1)).surface, 'sky')
  }
  const p = body(0, -15)
  move(plan, p, 0, 12, dt)
  assert.ok(p.z < -11.5)
  assert.equal(traceMap(plan, eye(mid), point(0, 0, -1)).surface, 'metal')
})

test('the strongroom has one walkable entrance, a blocked lintel and a clear view of the Pump', () => {
  const plan = maps.vault
  const pump = point(0, -15)
  const inside = point(0, -18.67)
  assert.ok(canWalk(plan, pump, inside) && canWalk(plan, inside, pump))
  assert.ok(visible(plan, eye(pump), eye(inside)))
  assert.equal(materialAt(plan, inside), 'metal')
  assert.equal(support(plan, inside, 0), 0)
  assert.equal(support(plan, point(3, -17), 0), Infinity)
  assert.ok(!visible(plan, point(0, -15, 3.7), point(0, -18.67, 3.7)))
  assert.ok(canWalk(plan, inside, navigation(plan).nearest(inside)))
})

test('the two midfield wagons let players step through and shoot out, with solid loaded ends and roofs', () => {
  const plan = maps.switchyard
  for (const x of [-7.05, 7.05]) {
    const a = point(x, -3),
      b = point(x, 3)
    assert.ok(canWalk(plan, a, b) && canWalk(plan, b, a))
    assert.ok(visible(plan, eye(a), eye(b)))
    assert.equal(support(plan, point(x, 0), 0), 0.22)
    assert.equal(materialAt(plan, point(x, 0, 0.22)), 'metal')
    assert.equal(support(plan, point(x + 2.2, 0), 0), Infinity)
    const hit = traceMap(plan, point(x, 0, 1.62), point(0, 0, 1))
    assert.equal(hit.at.y, 2.82)
    assert.equal(hit.surface, 'metal')
    const p = body(x, -3)
    move(plan, p, 0, 3, 0.54)
    assert.equal(p.y, 0.22)
    move(plan, p, 0, 3, 0.54)
    assert.ok(p.z > 2.99 && p.y < 0.01)
  }
})

test('the open grate is load-bearing metal for feet, shots and explosives', () => {
  const p = point(6.12, 7.04)
  assert.equal(support(maps.turbine, p, 0), 0)
  assert.equal(materialAt(maps.turbine, p), 'metal')
  for (const radius of [0, 0.1]) {
    const hit = traceMap(maps.turbine, eye(p), point(0, 0, -1), radius)
    assert.ok(Math.abs(hit.at.y - radius) < 0.0001)
    assert.equal(hit.surface, 'metal')
  }
})

test('a player can cross Spillway on two levels and a projectile cannot pass through the deck', () => {
  const plan = maps.spillway
  const p = body(0, 24.75)
  move(plan, p, 0, -24.75, 3.75)
  assert.ok(Math.abs(p.y - 3.35) < 0.001)
  assert.equal(materialAt(plan, p), 'metal')
  assert.ok(!visible(plan, eye(p), eye(point(0, 0))))
  assert.equal(support(plan, point(0, 0), 0), 0)
  assert.equal(support(plan, point(0, 0), 3.35), 3.35)
  const q = body(-4.5, 0)
  move(plan, q, 9, 0, 1.5)
  assert.equal(q.y, 0)
  assert.ok(q.x > 4.49)
  const floor = point(0, 18.75)
  assert.ok(Math.abs(rayMap(plan, point(floor.x, floor.z, 5), { x: 0, y: -1, z: 0 }) - 3.325) < 1e-5)
  move(plan, p, 0, -24.75, 3.75)
  assert.ok(p.grounded && p.y < 0.01)
})

test('diagonals have no speed bonus, high velocity cannot tunnel through walls, jumps land', () => {
  const plan = maps.vault
  const p = body(0, 2)
  walk(plan, p, { ...idle(), forward: 1, right: 1 }, dt)
  const straight = body(0, 2)
  walk(plan, straight, { ...idle(), forward: 1 }, dt)
  assert.ok(Math.abs(distance(p, point(0, 2)) - distance(straight, point(0, 2))) < 1e-5)
  assert.ok(distance(p, point(0, 2)) > 0 && distance(p, point(0, 2)) < poses.stand.speed * dt)
  move(plan, p, 0, 50, dt)
  assert.ok(p.z <= plan.halfZ - 0.339)
  const q = body(0, 0)
  move(plan, q, 0, 0, dt, true)
  assert.ok(!q.grounded && q.vy > 0)
  for (let i = 0; i < 60; i++) move(plan, q, 0, 0, dt)
  assert.ok(q.grounded && q.y === 0)
})

test('low cover protects a crouched player and blocks walking even when a shot can pass', () => {
  const a = point(10.95, 3.25),
    b = point(10.95, 6.6)
  assert.ok(!canWalk(maps.vault, a, b))
  assert.ok(visible(maps.vault, eye(a), eye(b)))
  assert.ok(!visible(maps.vault, { ...a, y: 1.04 }, { ...b, y: 1.04 }))
  const p = body(a.x, a.z)
  move(maps.vault, p, 0, 3, dt)
  assert.ok(p.z < 4.2)
})
