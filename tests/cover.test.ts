import test from 'node:test'
import assert from 'node:assert/strict'
import { hitTest, inventory } from '../src/arsenal.ts'
import { command } from '../src/protocol.ts'
import { eyeOf, visible, support, poses } from '../src/physics.ts'
import { walk } from '../src/movement.ts'
import { body, GuestMotion } from '../src/prediction.ts'
import { maps } from '../src/maps/index.ts'
import type { Block, Plan } from '../src/maps/plan.ts'
import { equip, idle, weaponOf, type Command } from '../src/rules.ts'
import { collect, nearbyDrop, Salvage } from '../src/salvage.ts'
import { advance, dt, game, input, place } from './common.ts'

function box(x: number, z: number, w: number, d: number, top: number, bottom = 0): Block {
  return { x, z, w, d, top, bottom, kind: 'cover', surface: 'metal' }
}
function fixture(...blocks: Block[]) {
  const m = game(),
    [p, q] = m.state.players
  place(p, 0, 0)
  place(q, 0, -6)
  q.yaw = Math.PI
  const plan: Plan = { ...maps.vault, blocks }
  const act = (c: Partial<Command>, frames = 25) => {
    for (let i = 0; i < frames; i++) walk(plan, p, { ...idle(), ...c }, dt)
  }
  return { p, q, plan, act }
}
test('lean rotates with yaw, exposes a real head and vacates its old position while feet remain planted', () => {
  const { p, q, plan, act } = fixture(box(-0.99, -0.94, 2.1, 0.8, 3))
  assert.equal(visible(plan, eyeOf(p), eyeOf(q)), false)
  act({ lean: 1 })
  const eye = eyeOf(p)
  assert.ok(eye.x > 0.4 && p.x === 0)
  assert.equal(visible(plan, eye, eyeOf(q)), true)
  const shoot = (x: number, y: number) => hitTest(plan, { x, y, z: -4 }, { x: 0, y: 0, z: 1 }, p)
  assert.ok(shoot(eye.x, eye.y).critical)
  assert.ok(!Number.isFinite(shoot(0, eye.y).t))
  assert.ok(Number.isFinite(shoot(0, 0.1).t))
  p.yaw = Math.PI / 2
  assert.ok(eyeOf(p).z < -0.4)
  act({})
  assert.equal(p.lean, 0)
})
test('lean cannot move the camera or shoulders into a wall, prone cancels, stale inputs return to centre', () => {
  const { p, act } = fixture(box(0.85, 0, 1, 2, 3))
  act({ lean: 1 })
  assert.ok(eyeOf(p).x < 0.11)
  act({ lean: -1 })
  assert.ok(eyeOf(p).x < -0.4)
  act({ lean: -1, stance: 'prone' })
  assert.equal(p.lean, 0)
  assert.equal(command({ ...idle(), lean: 800 })!.lean, 0)
  assert.equal(command({ ...idle(), lean: -1 })!.lean, -1)
  const m = game(),
    b = m.state.players[0]
  input(m, b, { lean: 1 })
  m.releaseHeld(b.id)
  assert.equal(m.controls.get(b.id)?.lean, 0)
})
test('crouch aim rises just over the obstacle, releases behind it, and respects a low bridge', () => {
  const { p, q, act, plan } = fixture(box(0, -1, 3, 1, 1.24))
  act({ stance: 'crouch' })
  assert.equal(visible(plan, eyeOf(p), eyeOf(q)), false)
  act({ stance: 'crouch', aim: true })
  assert.equal(p.stance, 'crouch')
  assert.ok(eyeOf(p).y > 1.4 && eyeOf(p).y < 1.6)
  assert.ok(visible(plan, eyeOf(p), eyeOf(q)))
  assert.ok(hitTest(plan, { x: 0, y: 1.46, z: -4 }, { x: 0, y: 0, z: 1 }, p).critical)
  act({ stance: 'crouch' })
  assert.equal(p.rise, 0)
  plan.blocks.push(box(0, 0, 2, 0.6, 2.2, 1.3))
  act({ stance: 'crouch', aim: true })
  assert.ok((p.rise ?? 0) < 0.051)
})
test('a crouched player on the pool rim fits beneath the balcony and cannot rise into it', () => {
  const m = game('tdm', 'grand')
  const p = m.state.players[0]
  place(p, 2.984, -9.188, 1.507)
  p.stance = 'crouch'
  p.grounded = false
  p.vy = -5.08
  assert.equal(support(m.plan, p, p.y, poses.stand.height), Infinity)
  assert.equal(support(m.plan, p, p.y, poses.crouch.height), 1.44)
  for (let i = 0; i < 20; i++) walk(m.plan, p, { ...idle(), stance: 'crouch', aim: true }, dt)
  assert.equal(p.y, 1.44)
  assert.ok(p.grounded && p.y + poses.crouch.height + (p.rise ?? 0) < 3.24)
  walk(m.plan, p, idle(), dt)
  assert.equal(p.stance, 'crouch')
})

test('guest steps out of a rejected vault on the correct side of narrow cover', () => {
  const { p, plan } = fixture(box(0, -0.78, 4, 0.6, 1.16))
  for (const granted of [false, true]) {
    place(p, 0, 0)
    const guest = new GuestMotion(),
      pos = body(p)
    guest.jump = true
    for (let i = 0; i < 90; i++) {
      const input = { ...idle(), forward: i === 0 ? 1 : 0 }
      if (granted) walk(plan, p, { ...idle(), forward: i === 12 ? 1 : 0, jump: i === 12 }, dt)
      guest.update(plan, pos, p, input, i * dt, dt)
      if (i === 10) assert.ok(pos.climb)
    }
    assert.equal(pos.climb, undefined)
    assert.ok(Math.abs(pos.z - p.z) < 0.01)
    assert.ok(pos.grounded && Number.isFinite(support(plan, pos, pos.y)))
    assert.ok(granted ? pos.z < -1.4 : pos.z === 0)
  }
})

test('guest corrects a stale shoulder lean against the wall at the new position', () => {
  const { p, plan } = fixture(box(0.85, 0, 1, 2, 3))
  const guest = new GuestMotion(),
    pos = { ...body(p), x: -0.92, lean: 0.433 }
  for (let i = 0; i < 36; i++) {
    guest.update(plan, pos, p, { ...idle(), lean: 1 }, i * dt, dt)
    assert.ok(eyeOf(pos).x + 0.218 <= 0.35)
  }
  assert.ok(Math.abs(pos.x) < 0.01)
  for (let i = 0; i < 20; i++) guest.update(plan, pos, p, { ...idle(), lean: -1 }, 0.6, dt)
  assert.ok(eyeOf(pos).x < -0.4)
})

test('vault clears a narrow box, mantles a wide one, and checks head clearance on approach', () => {
  for (const depth of [1, 4]) {
    const { p, act, plan } = fixture(box(0, -0.49 - depth / 2, 4, depth, 1.16))
    act({ jump: true, forward: 1 }, 1)
    assert.ok(p.climb)
    const predicted = body(p)
    for (let i = 0; i < 52; i++) {
      act({}, 1)
      walk(plan, predicted, idle(), dt)
      assert.equal(p.y, predicted.y)
      assert.ok(Number.isFinite(support(plan, p, p.y, poses.stand.height)))
    }
    assert.ok(p.grounded && !p.climb)
    assert.equal(p.y, depth === 1 ? 0 : 1.16)
    assert.ok(p.z < (depth === 1 ? -1.8 : -0.82))
  }
  const { p, act } = fixture(box(0, -1, 4, 1, 1.2), box(0, 0, 4, 1, 4, 2.3))
  act({ jump: true, forward: 1 }, 1)
  assert.ok(!p.climb)
})
test('sliding requires momentum, brakes against solids and cannot be chained from rest', () => {
  const { p, act } = fixture(box(0, -4.15, 4, 1, 1.5))
  act({ forward: 1, sprint: true }, 18)
  act({ stance: 'crouch' }, 1)
  assert.ok(p.slide)
  act({ stance: 'crouch' }, 40)
  assert.ok(!p.slide && p.z >= -3.311)
  act({}, 4)
  act({ stance: 'crouch' }, 1)
  assert.ok(!p.slide)
})
test('a death detaches the held weapon, a respawn does not erase it, and the first pickup wins', () => {
  const m = game(),
    [p, q] = m.state.players
  const a = maps.vault.spawns[0]
  place(q, a.x, a.z, a.y)
  place(p, a.x, a.z + 0.82, a.y)
  q.slots[0] = { key: 'launcher', ammo: 1, reserve: 1 }
  q.hp = 1
  input(m, p, { shoot: true })
  m.tick(dt)
  input(m, p, {})
  assert.equal(q.hp, 0)
  advance(m, 4.6)
  assert.equal(q.hp, 100)
  const d = m.state.drops[0]
  assert.equal(d.key, 'launcher')
  assert.ok(d.normal)
  place(p, d.x, d.z, d.y - 0.064)
  assert.equal(nearbyDrop(m.state, p)?.id, d.id)
  inventory(m.state, p, { ...idle(), pickup: true }, dt)
  assert.deepEqual(weaponOf(p), { key: 'launcher', ammo: 2, reserve: 0 })
  collect(m.state, q, d)
  assert.equal(weaponOf(q).key, 'rifle')
  assert.equal(m.state.drops.length, 0)
})
test('matching ammo tops up exactly the missing amount, excess stays and hostile infinite reserves are finite', () => {
  const m = game('holdout', 'court', 2),
    s = m.state,
    [p, q] = s.players
  const drops = new Salvage()
  q.slots[0] = { key: 'shotgun', ammo: 5, reserve: -1 }
  drops.release(m.plan, s, q)
  const d = s.drops[0]
  assert.equal(d.rounds, 6)
  p.slots[1] = equip('shotgun')
  p.slots[1].reserve -= 2
  collect(s, p, d)
  assert.equal(d.rounds, 4)
  assert.equal(p.slots[1].reserve, 12)
  assert.equal(p.active, 0)
  collect(s, p, d)
  assert.equal(d.rounds, 4)
  s.time += 39
  drops.update(m.plan, s, dt)
  assert.equal(s.drops.length, 0)
})
