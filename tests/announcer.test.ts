import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Announcer, Commentary, call, resultLine } from '../src/announcer.ts'
import { flags } from '../src/objectives.ts'
import { modes, idle, type Player } from '../src/rules.ts'
import { dt, game, place } from './common.ts'

test('the host attributes a timed double and triple, a fresh five-kill spree, shutdown and revenge', () => {
  const m = game('ffa', 'vault', 6)
  const s = m.state,
    [a, b, c, d, e, f] = s.players
  const voice = new Announcer()
  const frag = (time: number, p: Player, q: Player) => {
    s.time = time
    voice.kill(s, m.plan, p, q)
    return s.calls.at(-1)
  }
  frag(0.8, a, b)
  assert.equal(frag(4.3, a, c)?.key, 'double')
  assert.equal(s.calls.at(-1)?.to, a.id)
  assert.equal(frag(5, a, d)?.key, 'triple')
  const count = s.calls.length
  frag(8.51, a, e)
  assert.equal(s.calls.length, count)
  assert.equal(frag(14, a, f)?.key, 'spree')
  assert.equal(frag(15, f, a)?.key, 'shutdown')
  assert.equal(frag(19, a, f)?.key, 'revenge')
  assert.equal(s.calls.at(-1)?.follow, 'personal')
  const last = s.calls.length
  frag(21, a, a)
  frag(22, a, c)
  assert.equal(s.calls.length, last)
})

test('a real frag catches the flag carrier just before scoring, before the flag drops', () => {
  const m = game('ctf')
  const s = m.state,
    [a, b] = s.players
  const goal = m.plan.flags.red
  place(b, goal.x, goal.z + 2.7)
  place(a, goal.x, goal.z + 4)
  b.hp = 1
  s.flags.blue.carrier = b.id
  m.arsenal.fire(a, { ...idle(), shoot: true, aim: true })
  assert.equal(b.hp, 0)
  assert.equal(s.calls.at(-1)?.key, 'denied')
  assert.equal(s.calls.at(-1)?.to, a.id)
  assert.ok(s.flags.blue.dropped > 0 && !s.flags.blue.carrier)
  const voice = new Announcer()
  s.flags.blue.carrier = b.id
  s.flags.red.dropped = 10
  const count = s.calls.length
  voice.kill(s, m.plan, a, b)
  s.flags.red.dropped = 0
  b.z = goal.z + 5.1
  voice.kill(s, m.plan, a, b)
  assert.ok(s.calls.slice(count).every(c => c.key !== 'denied'))
})

for (const mode of ['ffa', 'tdm', 'ctf'] as const)
  test(mode + ' announces the final point for everyone and an individual result', () => {
    const m = game(mode)
    const s = m.state,
      [a, b] = s.players
    const level = modes[mode].limit - 2
    if (mode === 'ffa') a.kills = level
    else s.score.blue = level
    for (let i = 0; i < 2; i++) {
      if (mode === 'ctf') {
        place(a, m.plan.flags.blue.x, m.plan.flags.blue.z)
        s.flags.red.carrier = a.id
        flags(s, m.plan, dt)
      } else {
        place(a, 0, 1)
        place(b, 0, -1)
        a.cooldown = 0
        b.hp = 1
        m.arsenal.fire(a, { ...idle(), shoot: true, aim: true })
      }
      if (i === 0) {
        assert.equal(s.calls.at(-1)?.key, mode === 'ctf' ? 'lastCapture' : 'lastKill')
        assert.equal(s.calls.at(-1)?.to, undefined)
        assert.equal(s.winner, '')
      }
    }
    assert.ok(s.winner)
    assert.equal(resultLine(s, a), 'victory')
    assert.equal(resultLine(s, b), 'defeat')
  })

test('clients skip old, duplicate and private events and keep only the highest-priority pending call', () => {
  const s = game('tdm').state,
    [a, b] = s.players,
    c = new Commentary()
  s.waiting = [a.id]
  assert.equal(c.poll(s, a, true), undefined)
  s.waiting = []
  assert.equal(c.poll(s, a, true)?.key, 'tdm')
  c.consume()
  call(s, 'revenge', 2, a.id)
  call(s, 'denied', 5, b.id)
  call(s, 'spree', 3, a.id)
  call(s, 'double', 2, a.id)
  assert.equal(c.poll(s, a, true)?.key, 'spree')
  c.consume()
  assert.equal(c.poll(structuredClone(s), a, true), undefined)
  call(s, 'lastKill', 4)
  s.time += 2
  assert.equal(c.poll(s, a, true), undefined)
  call(s, 'triple', 3)
  assert.equal(c.poll(s, a, false), undefined)
  assert.equal(c.poll(s, a, true), undefined)
  call(s, 'spree', 3)
  assert.equal(c.poll(s, a, true)?.key, 'spree')
  s.time += 2
  assert.equal(c.poll(s, a, true), undefined)
  for (let i = 0; i < 14; i++) call(s, 'revenge', 2, b.id)
  assert.equal(s.calls.length, 10)
  assert.equal(c.poll(s, a, true), undefined)
  s.winner = 'blue'
  assert.equal(c.poll(s, a, true)?.key, 'victory')
  assert.equal(c.poll(s, a, true), undefined)
})

test('the hotel greeting, Holdout countdown, win and loss have dedicated lines', () => {
  assert.equal(game('ffa', 'grand').state.calls[0].key, 'welcome')
  const m = game('holdout', 'storm')
  const s = m.state,
    [a] = s.players
  assert.equal(s.calls[0].key, 'holdout')
  s.time = 6
  m.tick(dt)
  assert.equal(s.calls.at(-1)?.key, 'one')
  s.winner = 'red'
  assert.equal(resultLine(s, a), 'wiped')
  s.winner = 'blue'
  assert.equal(resultLine(s, a), 'complete')
})
