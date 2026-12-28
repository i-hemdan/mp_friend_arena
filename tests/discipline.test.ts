import assert from 'node:assert/strict'
import test from 'node:test'
import { Bots } from '../src/bots.ts'
import { Discipline, firingPost } from '../src/cover.ts'
import type { Plan } from '../src/maps/plan.ts'
import { eyeOf, facing, visible } from '../src/physics.ts'
import { leanLimit } from '../src/traversal.ts'
import { dt, game, place, seed } from './common.ts'

function duel() {
  const m = game('tdm'),
    s = m.state,
    [p, q] = s.players
  place(p, 0, 0)
  place(q, 0, -9)
  const plan: Plan = { ...m.plan, blocks: [] }
  s.time = 3
  return { s, p, q, plan, ai: new Discipline(plan) }
}

test('a corner check sweeps either side of a sound and never tracks silent motion behind cover', () => {
  const { s, p, q, ai } = duel()
  place(q, 0, -2)
  const heard = { x: q.x, y: q.y, z: q.z }
  ai.observe(s, p)
  const left = ai.choose(s, p, heard, undefined, undefined)
  assert.equal(left?.motion, 'duck')
  assert.ok(left?.quiet && left.watch && left.watch.x > 1)
  s.time += 0.5
  place(q, 4, -1)
  const right = ai.choose(s, p, heard, undefined, undefined)
  assert.ok(right?.quiet && right.watch && right.watch.x < -1)
  s.time += 0.51
  assert.equal(ai.choose(s, p, heard, undefined, undefined), undefined)
  s.time += 0.25
  ai.observe(s, p, q)
  assert.equal(ai.choose(s, p, q, q, undefined), undefined)
})

test('repeat exposure shortens reaction on higher levels but only at the same location', () => {
  for (const difficulty of ['easy', 'medium', 'hard'] as const) {
    const { s, p, q, ai } = duel()
    s.difficulty = difficulty
    assert.equal(ai.observe(s, p, q), 0)
    s.time += 0.32
    ai.observe(s, p)
    assert.equal(ai.observe(s, p, q), difficulty === 'easy' ? 0 : difficulty === 'medium' ? 0.055 : 0.095)
    s.time += 0.32
    ai.observe(s, p)
    q.x += 3
    assert.equal(ai.observe(s, p, q), 0)
    s.time += 5
    ai.observe(s, p)
    assert.equal(ai.observe(s, p, q), 0)
  }
})

test('a real firing post has a protected rest pose, exposed shoulder, and space for an ally', () => {
  const { s, p, q, plan, ai } = duel()
  plan.blocks = [{ x: 0, z: -2, w: 2.5, d: 0.94, top: 3, bottom: 0, kind: 'wall', surface: 'concrete' }]
  const a = firingPost(plan, p, q)!
  assert.ok(a && a.side && !a.crouch)
  const b = firingPost(plan, p, q, [a.at])!
  assert.ok(b && b.side === -a.side && Math.abs(a.at.x - b.at.x) > 1)
  place(p, a.at.x, a.at.z)
  p.yaw = facing(p, q)
  assert.equal(visible(plan, eyeOf(p), eyeOf(q)), false)
  const lean = leanLimit(plan, p, p.yaw, a.side) * a.side
  assert.ok(visible(plan, eyeOf({ ...p, lean }), eyeOf(q)))
  s.difficulty = 'hard'
  ai.observe(s, p, q)
  const peek = () => ai.choose(s, p, q, undefined, undefined)
  assert.equal(peek()?.lean, 0)
  s.time += 0.32
  const feint = peek()
  assert.ok(feint?.lean && feint.quiet)
  s.time += 0.32
  assert.equal(peek()?.lean, 0)
  s.time += 0.46
  const shooting = peek()
  assert.ok(shooting?.lean && !shooting.quiet)
  p.reload = 0.75
  assert.equal(peek()?.lean, 0)
})

test('near misses from opponents suppress once per shot, a teammate cannot pin the listener', () => {
  const { s, p, q, ai } = duel()
  ai.observe(s, p)
  const pass = (id: number) => {
    s.time += 0.11
    s.shots.push({
      id,
      time: s.time,
      owner: q.id,
      weapon: 'rifle',
      origin: { x: 0.6, y: 1.6, z: -9 },
      impacts: [{ at: { x: 0.6, y: 1.6, z: 7 }, surface: 'metal', normal: { x: 0, y: 0, z: -1 } }],
    })
    ai.observe(s, p)
  }
  q.team = p.team
  pass(1)
  assert.equal(ai.pressure(p), 0)
  q.team = 'red'
  pass(2)
  const first = ai.pressure(p)
  assert.ok(first > 0)
  ai.observe(s, p)
  assert.equal(ai.pressure(p), first)
  pass(3)
  assert.ok(ai.paused(p, s.time))
  s.time += 2.1
  ai.observe(s, p)
  assert.ok(!ai.paused(p, s.time) && ai.pressure(p) < 0.04)
})

test('a close threat can force a pistol draw while reloading, an empty pistol cannot', () => {
  for (const difficulty of ['easy', 'medium', 'hard'] as const)
    for (const ammo of [0, 3]) {
      const { s, p, q, plan } = duel()
      s.difficulty = difficulty
      place(q, 0, -4.9)
      p.reload = 1
      p.slots[1].ammo = ammo
      const c = new Bots(plan, seed()).command(s, p, dt)
      assert.equal(c.select, ammo && difficulty !== 'easy' ? 1 : -1)
      assert.ok(!c.shoot)
    }
})
