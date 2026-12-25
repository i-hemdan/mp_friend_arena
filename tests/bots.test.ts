import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Bots, sees } from '../src/bots.ts'
import { audibleStep, stepMix } from '../src/acoustics.ts'
import { Match } from '../src/game.ts'
import { dt, game, place, members, seed } from './common.ts'
import type { Stance } from '../src/physics.ts'

test('bots need line of sight in their forward arc and cannot target shielded enemies', () => {
  const g = game()
  const [bot, foe] = g.state.players
  place(bot, 0, 2)
  place(foe, 0, 8)
  assert.ok(!sees(g.plan, bot, foe))
  bot.yaw = Math.PI
  assert.ok(sees(g.plan, bot, foe))
  foe.shield = 0.5
  assert.ok(!sees(g.plan, bot, foe))
  place(bot, 3.2, 2)
  place(foe, 3.2, -5)
  assert.ok(!sees(g.plan, bot, foe))
})

test('a normal step behind the bot triggers a turn but a distant crawl does not', () => {
  function commandAfterStep(stance: Stance) {
    const g = game()
    const botAI = new Bots(g.plan, seed())
    const [bot, foe] = g.state.players
    place(bot, 0, 2)
    place(foe, 0, 8)
    botAI.command(g.state, bot, dt)
    g.state.time = 0.26
    foe.steps++
    foe.stepStance = foe.stance = stance
    const c = botAI.command(g.state, bot, dt)
    assert.ok(!c.shoot)
    return Math.abs(c.yaw)
  }
  assert.ok(commandAfterStep('stand') > 0.1)
  assert.equal(commandAfterStep('prone'), 0)
})

test('a lone flag attacker uses the underpass and both banks from the same start', () => {
  const crossings = new Set<number>()
  for (let i = 1; i <= 12; i++) {
    const g = new Match(members(), { mode: 'ctf', map: 'spillway' }, seed(i * 100))
    const [p, foe] = g.state.players
    p.bot = true
    place(p, -20, 0)
    place(foe, 25.5, 0)
    for (let frame = 0; frame < 12 * 60 && p.x < -0.25; frame++) g.tick(dt)
    assert.ok(p.x >= -0.25)
    crossings.add(Math.abs(p.z) < 3 ? 0 : Math.sign(p.z))
  }
  assert.deepEqual(crossings, new Set([0, -1, 1]))
})

test('walls muffle step sounds, and quiet movement is audible only within range', () => {
  const g = game()
  const [a, b] = g.state.players
  place(a, 0, 2)
  place(b, 0, 5)
  assert.ok(!stepMix(g.plan, a, b).blocked)
  b.stepStance = 'prone'
  assert.ok(audibleStep(g.plan, a, b))
  b.z = 7
  assert.ok(!audibleStep(g.plan, a, b))
  b.stepStance = 'crouch'
  assert.ok(audibleStep(g.plan, a, b))
  b.z = 10
  assert.ok(!audibleStep(g.plan, a, b))
  b.stepStance = 'stand'
  assert.ok(audibleStep(g.plan, a, b))
  place(a, 3.2, 2)
  place(b, 3.2, -5)
  assert.ok(stepMix(g.plan, a, b).blocked)
})
