import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mapIds, maps } from '../src/maps/index.ts'
import { point, type Position } from '../src/maps/plan.ts'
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

test('five original arenas with all three contested pickups', () => {
  assert.equal(mapIds.length, 5)
  for (const id of mapIds) {
    const plan = maps[id]
    assert.equal(plan.id, id)
    assert.deepEqual([...new Set(plan.pickups.map(p => p.weapon))].sort(), ['launcher', 'scout', 'shotgun'])
    for (const p of plan.pickups) assert.ok(Math.abs(p.x) < 1)
  }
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

test('a player can cross Spillway on two levels and a projectile cannot pass through the deck', () => {
  const plan = maps.spillway
  const p = body(0, 16.5)
  move(plan, p, 0, -16.5, 2.5)
  assert.ok(Math.abs(p.y - 3.35) < 0.001)
  assert.equal(materialAt(plan, p), 'metal')
  assert.ok(!visible(plan, eye(p), eye(point(0, 0))))
  assert.equal(support(plan, point(0, 0), 0), 0)
  assert.equal(support(plan, point(0, 0), 3.35), 3.35)
  const q = body(-3, 0)
  move(plan, q, 6, 0, 1)
  assert.equal(q.y, 0)
  assert.ok(q.x > 2.99)
  const floor = point(0, 12.5)
  assert.ok(Math.abs(rayMap(plan, point(floor.x, floor.z, 5), { x: 0, y: -1, z: 0 }) - 3.325) < 1e-5)
  move(plan, p, 0, -16.5, 2.5)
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
  const a = point(7.3, 1.55),
    b = point(7.3, 4.9)
  assert.ok(!canWalk(maps.vault, a, b))
  assert.ok(visible(maps.vault, eye(a), eye(b)))
  assert.ok(!visible(maps.vault, { ...a, y: 1.04 }, { ...b, y: 1.04 }))
  const p = body(a.x, a.z)
  move(maps.vault, p, 0, 3, dt)
  assert.ok(p.z < 2.5)
})
