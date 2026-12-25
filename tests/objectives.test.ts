import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mapIds } from '../src/maps/index.ts'
import { point } from '../src/maps/plan.ts'
import { carrying, home, modes } from '../src/rules.ts'
import { dropFlag } from '../src/objectives.ts'
import { advance, dt, game, input, place } from './common.ts'

test('touch, carry and capture on each map with a score limit and no kill-based CTF win', () => {
  for (const map of mapIds) {
    const m = game('ctf', map)
    const [a, b] = m.state.players
    const { blue, red } = m.plan.flags
    Object.assign(b, point(0, 0))
    a.kills = 100
    for (let i = 1; i <= modes.ctf.limit; i++) {
      Object.assign(a, red)
      a.shield = 1
      m.tick(dt)
      assert.ok(carrying(m.state, a))
      assert.equal(a.shield, 0)
      Object.assign(a, blue)
      m.tick(dt)
      assert.equal(a.captures, i)
      assert.equal(m.state.score.blue, i)
      assert.ok(home(m.state.flags.red))
    }
    assert.equal(m.state.winner, 'blue')
  }
})

test('both flags out blocks captures until a defender returns the dropped flag', () => {
  const m = game('ctf', 'vault', 4)
  const [blue, red, ally] = m.state.players
  const flags = m.state.flags
  Object.assign(blue, m.plan.flags.red)
  Object.assign(red, m.plan.flags.blue)
  m.tick(dt)
  assert.ok(carrying(m.state, red) && carrying(m.state, blue))
  Object.assign(blue, m.plan.flags.blue)
  place(red, 0, 0)
  m.tick(dt)
  assert.equal(blue.captures, 0)
  m.remove(red.id)
  assert.equal(flags.blue.dropped, 15)
  place(ally, 0, 0)
  m.tick(dt)
  assert.equal(ally.returns, 1)
  assert.equal(blue.captures, 1)
  assert.ok(home(flags.blue) && home(flags.red))
})

test('a kill or removal drops the flag, attackers can recover it and timers return it', () => {
  const m = game('ctf')
  const [a, b] = m.state.players
  Object.assign(a, m.plan.flags.red)
  m.tick(dt)
  place(a, 0, 1)
  place(b, 0, 4)
  input(m, b, { shoot: true })
  advance(m, 0.5)
  input(m, b)
  const f = m.state.flags.red
  assert.equal(a.hp, 0)
  assert.equal(f.carrier, '')
  assert.ok(f.dropped > 14)
  assert.equal(m.state.score.red, 0)
  advance(m, 3)
  place(a, 0, 1)
  m.tick(dt)
  assert.equal(f.carrier, a.id)
  m.remove(a.id)
  assert.equal(f.dropped, 15)
  advance(m, 15.1)
  assert.ok(home(f))
  assert.equal(f.x, m.plan.flags.red.x)
})

test('a dropped flag falls onto the same floor even along stacked routes', () => {
  const m = game('ctf', 'spillway')
  const p = m.state.players[0]
  for (const [air, floor] of [
    [3.92, 3.35],
    [0.34, 0],
  ]) {
    Object.assign(p, m.plan.flags.red)
    m.tick(dt)
    assert.ok(carrying(m.state, p))
    place(p, 0, 0, air)
    dropFlag(m.state, m.plan, p)
    const f = m.state.flags.red
    assert.equal(f.y, floor)
    Object.assign(f, m.plan.flags.red, { dropped: 0 })
  }
})

test('a flag dropped at the lip of the fort stays reachable from the deck', () => {
  const m = game('ctf', 'relay')
  const [runner, defender] = m.state.players
  const f = m.state.flags.red
  Object.assign(runner, m.plan.flags.red)
  m.tick(dt)
  assert.ok(carrying(m.state, runner))
  // Just outside the north ramp, the centre is over air but the player's
  // feet still touch the deck. The corner below cannot be reached.
  place(runner, -3.82, -9.78, 3.8)
  dropFlag(m.state, m.plan, runner)
  assert.deepEqual([f.x, f.z, f.y], [-3.82, -9.75, 3.8])
  place(runner, 0, -26)
  place(defender, -4.1, -9, 3.8)
  m.tick(dt)
  assert.equal(defender.returns, 1)
  assert.ok(home(f))
})

test('non-objective modes never grant or score flags', () => {
  for (const mode of ['tdm', 'ffa'] as const) {
    const m = game(mode)
    const p = m.state.players[0]
    Object.assign(p, m.plan.flags.red)
    m.tick(dt)
    assert.ok(home(m.state.flags.red))
    Object.assign(p, m.plan.flags.blue)
    m.tick(dt)
    assert.equal(p.captures, 0)
  }
})
