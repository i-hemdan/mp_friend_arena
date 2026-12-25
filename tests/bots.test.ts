import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Bots, sees } from '../src/bots.ts'
import { inventory } from '../src/arsenal.ts'
import { audibleStep, stepMix } from '../src/acoustics.ts'
import { Match } from '../src/game.ts'
import { botDifficulty, defaults, difficultyIds, type Difficulty } from '../src/rules.ts'
import { dt, game, place, members, seed } from './common.ts'
import type { Stance } from '../src/physics.ts'

test('matches default to Medium and ignore unknown saved difficulty values', () => {
  assert.equal(defaults.difficulty, 'medium')
  assert.equal(game().state.difficulty, 'medium')
  for (const invalid of [null, undefined, '', 'harder', 'constructor', '__proto__']) {
    assert.equal(botDifficulty(invalid), 'medium')
  }
  for (const difficulty of difficultyIds) {
    const g = new Match(members(), { ...defaults, difficulty }, seed())
    assert.equal(g.state.difficulty, difficulty)
    assert.equal(botDifficulty(difficulty), difficulty)
  }
})

// A ten-metre, unobstructed lane with a stationary R30 shooter. Let the
// controller aim and fire real rounds, but hold movement and pads constant.
function rifleTrial(difficulty: Difficulty, moving: boolean, initial: number) {
  const rng = seed(initial)
  const g = new Match(members(), { ...defaults, difficulty }, rng)
  const brain = new Bots(g.plan, rng)
  const s = g.state
  const [bot, foe] = s.players
  place(bot, 0, 5)
  place(foe, 0, -5)
  s.pads = []
  const phase = rng() * Math.PI * 2
  let first = 0
  for (let i = 1; i <= 120; i++) {
    s.time = i * dt
    if (moving) foe.x = 1.38 * Math.sin(phase + s.time * 3.75)
    // Keep every trial the same length even if six bullets have connected.
    foe.hp = 100
    const c = brain.command(s, bot, dt)
    bot.yaw = c.yaw
    bot.pitch = c.pitch
    bot.stance = c.stance
    inventory(s, bot, c, dt)
    g.arsenal.fire(bot, c)
    if (bot.shots && !first) first = s.time
  }
  assert.ok(first > 0)
  return { first, shots: bot.shots, hits: bot.hits }
}

test('reaction, rifle cadence and tracking separate the levels, and dodging helps', () => {
  function sample(level: Difficulty, moving = true) {
    let hits = 0,
      shots = 0,
      first = 0
    const n = 96
    for (let i = 0; i < n; i++) {
      const r = rifleTrial(level, moving, 6971 + i * 5557)
      hits += r.hits
      shots += r.shots
      first += r.first
    }
    return { first: first / n, shots: shots / n, accuracy: hits / shots }
  }
  const easy = sample('easy'),
    medium = sample('medium'),
    hard = sample('hard')
  assert.ok(hard.first > 0.2 && hard.first + 0.1 < medium.first && medium.first + 0.1 < easy.first)
  assert.ok(easy.shots < medium.shots && medium.shots < hard.shots)
  assert.ok(easy.accuracy + 0.05 < medium.accuracy && medium.accuracy + 0.05 < hard.accuracy)
  assert.ok(sample('easy', false).accuracy > easy.accuracy + 0.05)
  assert.ok(sample('medium', false).accuracy > medium.accuracy + 0.03)
})

test('every level stops a burst immediately at cover or spawn protection and must reacquire', () => {
  for (const difficulty of difficultyIds) {
    for (const cover of [true, false]) {
      const g = new Match(members(), { ...defaults, difficulty }, seed())
      const brain = new Bots(g.plan, seed())
      const [bot, foe] = g.state.players
      place(bot, 0, 5)
      place(foe, 0, -5)
      const step = () => {
        g.state.time += dt
        const c = brain.command(g.state, bot, dt)
        bot.yaw = c.yaw
        bot.pitch = c.pitch
        return c.shoot
      }
      while (!step()) assert.ok(g.state.time < 1.5)
      if (cover) place(foe, 5, -6.4)
      else foe.shield = 1
      assert.ok(!sees(g.plan, bot, foe))
      assert.equal(step(), false)
      place(foe, 0, -5)
      for (let i = 0; i < 12; i++) assert.equal(step(), false)
    }
  }
})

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
  place(bot, 4.8, 1.3)
  place(foe, 4.8, -6.2)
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

test('a lone attacker uses the underpass and both banks at every difficulty', () => {
  for (const difficulty of difficultyIds) {
    const crossings = new Set<number>()
    for (let i = 1; i <= 12; i++) {
      const g = new Match(members(), { mode: 'ctf', map: 'spillway', difficulty }, seed(i * 100))
      const [p, foe] = g.state.players
      p.bot = true
      place(p, -30, 0)
      place(foe, 38.25, 0)
      for (let frame = 0; frame < 12 * 60 && p.x < -0.25; frame++) g.tick(dt)
      assert.ok(p.x >= -0.25)
      const deck = g.plan.blocks.find(b => b.kind === 'deck' && b.bottom > 0)!
      if (Math.abs(p.z - deck.z) < deck.d / 2) {
        assert.equal(p.y, 0, 'the direct attack goes under the bridge')
        crossings.add(0)
      } else {
        assert.ok(Math.abs(p.z) >= 24, 'the flank goes around the end of the ramp')
        crossings.add(Math.sign(p.z))
      }
    }
    assert.deepEqual(crossings, new Set([0, -1, 1]))
  }
})

test('Easy bots break a double flag steal on Turbine instead of looping at the bases', () => {
  const g = new Match(members(6, true), { mode: 'ctf', map: 'turbine', difficulty: 'easy' }, seed(600415))
  for (let i = 0; i < 300 * 60 && !g.state.winner; i++) g.tick(dt)
  assert.ok(g.state.winner, JSON.stringify(g.state.score))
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
  place(a, 4.8, 1.3)
  place(b, 4.8, -6.2)
  assert.ok(stepMix(g.plan, a, b).blocked)
})
